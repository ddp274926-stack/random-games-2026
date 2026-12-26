import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import {GoogleGenAI} from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

// Admin session storage (in-memory only; Bearer token never persisted in localStorage)
const adminSessions = new Map<string, {createdAt: number; lastSeenAt: number}>();
let claimedAdminHash: {salt: string; hash: string} | null = null;

// In-memory telemetry & payment logs for Owner DATA section
interface TelemetryEntry {
  id: string;
  handle: string;
  name: string;
  tgId: number | null;
  isTelegramApp: boolean;
  ip: string;
  origin: string;
  userAgent: string;
  totalDeposited: number;
  refCodeUsed: string;
  firstSeenAt: number;
  lastSeenAt: number;
  visitCount: number;
  flagged: boolean;
  flagReason: string;
}

interface StarsPaymentLog {
  id: string;
  tgUserId: number | null;
  handle: string;
  amountStars: number;
  payload: string;
  createdAt: number;
}

const telemetryByKey = new Map<string, TelemetryEntry>();
const recentPayments: StarsPaymentLog[] = [];
const knownTelegramUsers = new Set<number>();

// Persistent runtime media & announcements store (survives restarts)
const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const STORE_FILE = path.join(DATA_DIR, 'runtime-store.json');

interface ServerBanner {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  target: string;
  theme: string;
  imageUrl?: string;
  active: boolean;
  createdAt: number;
}

interface ServerBroadcast {
  id: string;
  title: string;
  text: string;
  imageUrl?: string;
  buttonText?: string;
  buttonUrl?: string;
  telegramSent: number;
  telegramFailed: number;
  createdAt: number;
}

interface RuntimeStore {
  banners: ServerBanner[];
  broadcasts: ServerBroadcast[];
  telegramUserIds: number[];
  creditedTonTxHashes: string[];
}

const TON_MERCHANT_WALLET = 'UQBYVSiSshxqUjBZw9Eme0gpGyy4L06rYi11H4oDYbS5st1v';
const creditedTonTxs = new Set<string>();

function ensureDataDirs() {
  fs.mkdirSync(UPLOADS_DIR, {recursive: true});
}

function loadRuntimeStore(): RuntimeStore {
  try {
    ensureDataDirs();
    if (!fs.existsSync(STORE_FILE)) {
      return {banners: [], broadcasts: [], telegramUserIds: [], creditedTonTxHashes: []};
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<RuntimeStore>;
    const ids = Array.isArray(parsed.telegramUserIds) ? parsed.telegramUserIds : [];
    for (const id of ids) {
      if (Number.isFinite(id)) knownTelegramUsers.add(Number(id));
    }
    const hashes = Array.isArray(parsed.creditedTonTxHashes) ? parsed.creditedTonTxHashes : [];
    for (const h of hashes) {
      if (typeof h === 'string' && h) creditedTonTxs.add(h);
    }
    return {
      banners: Array.isArray(parsed.banners) ? parsed.banners : [],
      broadcasts: Array.isArray(parsed.broadcasts) ? parsed.broadcasts : [],
      telegramUserIds: ids,
      creditedTonTxHashes: hashes,
    };
  } catch {
    return {banners: [], broadcasts: [], telegramUserIds: [], creditedTonTxHashes: []};
  }
}

const runtimeStore: RuntimeStore = loadRuntimeStore();

function saveRuntimeStore() {
  try {
    ensureDataDirs();
    runtimeStore.telegramUserIds = [...knownTelegramUsers];
    runtimeStore.creditedTonTxHashes = [...creditedTonTxs].slice(-500);
    fs.writeFileSync(STORE_FILE, JSON.stringify(runtimeStore, null, 2), 'utf8');
  } catch {
    // ignore disk errors in restricted containers
  }
}

const SAFE_UPLOAD_NAME_RE = /^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp|gif)$/;
const DATA_URL_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/;

function persistImageDataUrl(dataUrl: string, prefix: string): {ok: true; imageUrl: string; filePath: string; mime: string} | {ok: false; error: string} {
  const m = DATA_URL_IMAGE_RE.exec(dataUrl.trim());
  if (!m) {
    return {ok: false, error: 'Поддерживаются только изображения PNG, JPG, WEBP или GIF.'};
  }
  const rawExt = m[1].toLowerCase();
  const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
  const mime = `image/${rawExt === 'jpg' ? 'jpeg' : rawExt}`;
  const buffer = Buffer.from(m[2], 'base64');
  if (buffer.length === 0 || buffer.length > 4 * 1024 * 1024) {
    return {ok: false, error: 'Размер изображения должен быть не больше 4 МБ.'};
  }
  ensureDataDirs();
  const filename = `${prefix}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const filePath = path.join(UPLOADS_DIR, filename);
  fs.writeFileSync(filePath, buffer);
  return {ok: true, imageUrl: `/api/uploads/${filename}`, filePath, mime};
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

// Shared Gemini client (server-side only)
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
  });
}

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function hashPasscode(pass: string, salt = crypto.randomBytes(16).toString('hex')): {salt: string; hash: string} {
  const hash = crypto.scryptSync(pass, salt, 64).toString('hex');
  return {salt, hash};
}

function verifyClaimedPasscode(pass: string): boolean {
  if (!claimedAdminHash) return false;
  const check = crypto.scryptSync(pass, claimedAdminHash.salt, 64).toString('hex');
  return safeCompare(check, claimedAdminHash.hash);
}

function issueAdminToken(): string {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  adminSessions.set(token, {createdAt: now, lastSeenAt: now});
  return token;
}

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({error: 'Требуется авторизация администратора.'});
    return;
  }
  const token = header.slice(7).trim();
  const sess = adminSessions.get(token);
  if (!sess) {
    res.status(401).json({error: 'Сессия истекла — введите код снова.'});
    return;
  }
  // 12h TTL
  if (Date.now() - sess.createdAt > 1000 * 60 * 60 * 12) {
    adminSessions.delete(token);
    res.status(401).json({error: 'Сессия истекла — введите код снова.'});
    return;
  }
  sess.lastSeenAt = Date.now();
  next();
}

function extractClientIp(req: express.Request): string {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim().slice(0, 64);
  }
  return (req.ip || req.socket?.remoteAddress || 'unknown').replace('::ffff:', '').slice(0, 64);
}

function recomputeFraudFlags() {
  const ipHandles = new Map<string, Set<string>>();
  for (const entry of telemetryByKey.values()) {
    if (!entry.ip || entry.ip === 'unknown') continue;
    const set = ipHandles.get(entry.ip) || new Set<string>();
    set.add(entry.handle.toLowerCase());
    ipHandles.set(entry.ip, set);
  }

  for (const entry of telemetryByKey.values()) {
    const shared = ipHandles.get(entry.ip);
    const reasons: string[] = [];
    if (shared && shared.size > 1) {
      reasons.push(`Совпадение IP с ${shared.size} аккаунтами`);
    }
    if (entry.refCodeUsed && entry.handle && entry.refCodeUsed.toLowerCase().includes(entry.handle.replace('@', '').toLowerCase()) && entry.handle.replace('@', '').length >= 3) {
      reasons.push('Похоже на самореферал');
    }
    if (shared && shared.size > 1 && entry.refCodeUsed) {
      reasons.push('Риск обхода реферальной системы (IP + реф-код)');
    }
    entry.flagged = reasons.length > 0;
    entry.flagReason = reasons.join(' · ');
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({limit: '7mb'}));

  /* ---------- Admin Lock Auth Routes ---------- */
  app.get('/api/admin/auth-status', (_req, res) => {
    const envConfigured = Boolean(process.env.ADMIN_ACCESS_PASSWORD?.trim());
    res.json({
      configured: envConfigured || Boolean(claimedAdminHash),
      needsSetup: !envConfigured && !claimedAdminHash,
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    const envPass = process.env.ADMIN_ACCESS_PASSWORD?.trim();
    if (envPass || claimedAdminHash) {
      res.status(409).json({error: 'Пароль администратора уже настроен.'});
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (password.length < 6) {
      res.status(400).json({error: 'Минимум 6 символов для кода доступа.'});
      return;
    }
    claimedAdminHash = hashPasscode(password);
    const token = issueAdminToken();
    res.json({ok: true, token});
  });

  app.post('/api/admin/login', (req, res) => {
    const raw = typeof req.body?.password === 'string' ? req.body.password : '';
    const password = raw.trim();
    if (!password) {
      res.status(400).json({error: 'Введите код доступа.'});
      return;
    }
    const envPass = process.env.ADMIN_ACCESS_PASSWORD?.trim();
    const ok = envPass ? safeCompare(password, envPass) : verifyClaimedPasscode(password);
    if (!ok) {
      res.status(403).json({error: 'Неверный код доступа.'});
      return;
    }
    const token = issueAdminToken();
    res.json({ok: true, token});
  });

  app.post('/api/admin/logout', (req, res) => {
    const header = req.headers.authorization || '';
    if (header.startsWith('Bearer ')) {
      adminSessions.delete(header.slice(7).trim());
    }
    res.json({ok: true});
  });

  /* ---------- Telegram Stars Invoice & Webhook ---------- */
  app.post('/api/telegram/create-invoice', async (req, res) => {
    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
    if (!token) {
      res.status(503).json({
        configured: false,
        error: 'TELEGRAM_BOT_TOKEN не задан в Settings → Secrets.',
      });
      return;
    }

    const amount = Math.floor(Number(req.body?.amount) || 0);
    if (!Number.isFinite(amount) || amount < 1 || amount > 100000) {
      res.status(400).json({error: 'Некорректная сумма (от 1 до 100 000 Stars).'});
      return;
    }

    const handle = typeof req.body?.handle === 'string' ? req.body.handle.slice(0, 64) : 'player';
    const tgUserId = Number.isFinite(Number(req.body?.tgUserId)) ? Number(req.body.tgUserId) : null;
    const payload = `vs_${tgUserId ?? 'web'}_${Date.now()}_${amount}`;

    try {
      const tgResp = await fetch(`https://api.telegram.org/bot${token}/createInvoiceLink`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          title: 'Пополнение Vortex Bet',
          description: `Пакет ${amount} Stars для ${handle}`,
          payload,
          currency: 'XTR',
          prices: [{label: `${amount} Stars`, amount}],
        }),
      });
      const data = (await tgResp.json()) as {ok?: boolean; result?: string; description?: string};
      if (!tgResp.ok || !data.ok || !data.result) {
        res.status(502).json({error: data.description || 'Telegram Bot API отклонил создание счёта.'});
        return;
      }
      res.json({ok: true, invoiceUrl: data.result, payload});
    } catch {
      res.status(502).json({error: 'Ошибка соединения с Telegram Bot API.'});
    }
  });

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ok: true});
  });

  app.post('/api/telegram/webhook', async (req, res) => {
    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const update = req.body as {
      pre_checkout_query?: {id: string; total_amount: number; invoice_payload: string};
      message?: {
        text?: string;
        chat?: {id?: number};
        from?: {id?: number; username?: string};
        successful_payment?: {total_amount: number; invoice_payload: string; telegram_payment_charge_id?: string};
      };
    };

    try {
      if (update?.pre_checkout_query && token) {
        await fetch(`https://api.telegram.org/bot${token}/answerPreCheckoutQuery`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({pre_checkout_query_id: update.pre_checkout_query.id, ok: true}),
        });
      }

      const msgText = update?.message?.text?.trim() || '';
      if (msgText.startsWith('/start') && token) {
        const chatId = update?.message?.chat?.id ?? update?.message?.from?.id;
        const fwdHost = req.headers['x-forwarded-host'];
        const host = typeof fwdHost === 'string' && fwdHost ? fwdHost.split(',')[0].trim() : req.headers.host;
        const miniAppUrl =
          process.env.APP_URL?.trim() ||
          (host ? `https://${host}` : 'https://ais-pre-zaz4ixjipwi5lhfodlngjj-604394960800.asia-east1.run.app');
        if (chatId) {
          void fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
              chat_id: chatId,
              text:
                '🎁💎 Vortex Bet — NFT-подарки за игру!\n\n' +
                'Каждые 24 часа — бесплатный кейс. Внутри: ракетка, мины, плинко, PvP-колесо, хоккей и кирка.',
              reply_markup: {
                inline_keyboard: [[{text: '🎮 Играть', web_app: {url: miniAppUrl}}]],
              },
            }),
          }).catch(() => {});
        }
      }

      res.json({ok: true});

      if (update?.message?.from?.id && Number.isFinite(update.message.from.id)) {
        const uid = Number(update.message.from.id);
        if (!knownTelegramUsers.has(uid)) {
          knownTelegramUsers.add(uid);
          saveRuntimeStore();
        }
      }

      if (update?.message?.successful_payment) {
        const pay = update.message.successful_payment;
        recentPayments.unshift({
          id: pay.telegram_payment_charge_id || `pay_${Date.now()}`,
          tgUserId: update.message.from?.id ?? null,
          handle: update.message.from?.username ? `@${update.message.from.username}` : 'tg_user',
          amountStars: pay.total_amount,
          payload: pay.invoice_payload,
          createdAt: Date.now(),
        });
        if (recentPayments.length > 100) recentPayments.length = 100;
      }
    } catch {
      if (!res.headersSent) res.json({ok: true});
    }
  });

  app.post('/api/admin/telegram-webhook', requireAdmin, async (req, res) => {
    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
    if (!token) {
      res.status(503).json({error: 'TELEGRAM_BOT_TOKEN не задан в Settings → Secrets.'});
      return;
    }
    const rawAppUrl = typeof req.body?.appUrl === 'string' ? req.body.appUrl.trim() : '';
    const fwdHost = req.headers['x-forwarded-host'];
    const host = typeof fwdHost === 'string' && fwdHost ? fwdHost.split(',')[0].trim() : req.headers.host;
    const baseUrl =
      (rawAppUrl && isSafeHttpUrl(rawAppUrl) ? rawAppUrl.replace(/\/+$/, '') : '') ||
      process.env.APP_URL?.trim().replace(/\/+$/, '') ||
      (host ? `https://${host}` : '');
    if (!baseUrl) {
      res.status(400).json({error: 'Не удалось определить URL сервера для вебхука.'});
      return;
    }

    try {
      const whResp = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({url: `${baseUrl}/api/telegram/webhook`}),
      });
      const whData = (await whResp.json()) as {ok?: boolean; description?: string};
      if (!whResp.ok || !whData.ok) {
        res.status(502).json({error: whData.description || 'Telegram отклонил setWebhook.'});
        return;
      }
      await fetch(`https://api.telegram.org/bot${token}/setChatMenuButton`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          menu_button: {
            type: 'web_app',
            text: '🎮 Играть',
            web_app: {url: baseUrl},
          },
        }),
      }).catch(() => {});
      res.json({ok: true, webhookUrl: `${baseUrl}/api/telegram/webhook`, appUrl: baseUrl});
    } catch {
      res.status(502).json({error: 'Ошибка соединения с Telegram Bot API.'});
    }
  });

  /* ---------- Real On-Chain TON Deposit Verification ---------- */
  app.post('/api/ton/verify-deposit', async (req, res) => {
    const memo = typeof req.body?.memo === 'string' ? req.body.memo.trim().slice(0, 80) : '';
    const amountStars = Math.round(Number(req.body?.amountStars) || 0);
    const minNanoTon = Math.round(Number(req.body?.minNanoTon) || 0);
    if (!memo || amountStars <= 0 || minNanoTon <= 0) {
      res.status(400).json({error: 'Некорректные параметры проверки TON-перевода.'});
      return;
    }

    try {
      const url = `https://toncenter.com/api/v2/getTransactions?address=${encodeURIComponent(TON_MERCHANT_WALLET)}&limit=25`;
      const resp = await fetch(url);
      if (!resp.ok) {
        res.status(502).json({error: 'Сеть TON временно недоступна. Попробуйте через 10 секунд.'});
        return;
      }
      const data = (await resp.json()) as {
        ok?: boolean;
        result?: Array<{
          transaction_id?: {hash?: string};
          in_msg?: {value?: string; message?: string};
        }>;
      };
      if (!data.ok || !Array.isArray(data.result)) {
        res.status(502).json({error: 'Не удалось получить транзакции кошелька TON.'});
        return;
      }

      const minAccepted = Math.floor(minNanoTon * 0.97);
      const match = data.result.find((tx) => {
        const hash = tx.transaction_id?.hash;
        if (!hash || creditedTonTxs.has(hash)) return false;
        const msg = (tx.in_msg?.message || '').trim();
        const val = Number(tx.in_msg?.value || 0);
        return msg === memo && Number.isFinite(val) && val >= minAccepted;
      });

      if (!match || !match.transaction_id?.hash) {
        res.json({ok: true, paid: false});
        return;
      }

      creditedTonTxs.add(match.transaction_id.hash);
      saveRuntimeStore();
      res.json({
        ok: true,
        paid: true,
        txHash: match.transaction_id.hash,
        amountStars,
      });
    } catch {
      res.status(502).json({error: 'Ошибка проверки транзакции в блокчейне TON.'});
    }
  });

  /* ---------- Client Telemetry Check-in (for Owner DATA tab) ---------- */
  app.post('/api/telemetry/checkin', (req, res) => {
    const ip = extractClientIp(req);
    const origin = String(req.headers.origin || req.headers.referer || 'direct').slice(0, 120);
    const userAgent = String(req.headers['user-agent'] || '').slice(0, 140);
    const handle = typeof req.body?.handle === 'string' ? req.body.handle.slice(0, 64) : '@guest';
    const name = typeof req.body?.name === 'string' ? req.body.name.slice(0, 80) : 'Гость';
    const tgId = Number.isFinite(Number(req.body?.tgId)) ? Number(req.body.tgId) : null;
    if (tgId) {
      knownTelegramUsers.add(tgId);
      saveRuntimeStore();
    }
    const isTelegramApp = Boolean(req.body?.isTelegramApp);
    const totalDeposited = Math.max(0, Number(req.body?.totalDeposited) || 0);
    const refCodeUsed = typeof req.body?.refCodeUsed === 'string' ? req.body.refCodeUsed.slice(0, 40) : '';

    const key = tgId ? `tg:${tgId}` : `h:${handle.toLowerCase()}`;
    const now = Date.now();
    const existing = telemetryByKey.get(key);
    if (existing) {
      existing.ip = ip;
      existing.origin = origin;
      existing.userAgent = userAgent;
      existing.isTelegramApp = isTelegramApp;
      existing.name = name;
      existing.totalDeposited = Math.max(existing.totalDeposited, totalDeposited);
      if (refCodeUsed) existing.refCodeUsed = refCodeUsed;
      existing.lastSeenAt = now;
      existing.visitCount += 1;
    } else {
      telemetryByKey.set(key, {
        id: `DT-${Math.floor(1000 + Math.random() * 8900)}`,
        handle,
        name,
        tgId,
        isTelegramApp,
        ip,
        origin,
        userAgent,
        totalDeposited,
        refCodeUsed,
        firstSeenAt: now,
        lastSeenAt: now,
        visitCount: 1,
        flagged: false,
        flagReason: '',
      });
    }

    recomputeFraudFlags();
    res.json({ok: true});
  });

  /* ---------- Owner DATA Endpoint (Protected) ---------- */
  app.get('/api/admin/telemetry', requireAdmin, (_req, res) => {
    recomputeFraudFlags();
    const entries = [...telemetryByKey.values()].sort((a, b) => b.lastSeenAt - a.lastSeenAt);
    res.json({entries, payments: recentPayments, telegramRecipientsCount: knownTelegramUsers.size});
  });

  /* ---------- Safe Uploaded Media Serving ---------- */
  app.get('/api/uploads/:filename', (req, res) => {
    const filename = path.basename(String(req.params.filename || ''));
    if (!SAFE_UPLOAD_NAME_RE.test(filename)) {
      res.status(404).end();
      return;
    }
    const filePath = path.join(UPLOADS_DIR, filename);
    if (!fs.existsSync(filePath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(filePath);
  });

  /* ---------- Shared Banners & Public Feed API ---------- */
  app.get('/api/public-feed', (_req, res) => {
    res.setHeader('Cache-Control', 'private, max-age=15');
    res.json({
      banners: runtimeStore.banners,
      broadcasts: runtimeStore.broadcasts.slice(0, 20),
    });
  });

  app.get('/api/banners', (_req, res) => {
    res.json({banners: runtimeStore.banners});
  });

  app.post('/api/admin/banner-upload', requireAdmin, (req, res) => {
    const dataUrl = typeof req.body?.imageDataUrl === 'string' ? req.body.imageDataUrl : '';
    const saved = persistImageDataUrl(dataUrl, 'banner');
    if (!saved.ok) {
      res.status(400).json({error: saved.error});
      return;
    }
    res.json({ok: true, imageUrl: saved.imageUrl});
  });

  app.post('/api/admin/banners', requireAdmin, (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 120) : '';
    if (!title) {
      res.status(400).json({error: 'Укажите заголовок баннера.'});
      return;
    }
    const banner: ServerBanner = {
      id: typeof req.body?.id === 'string' && req.body.id ? req.body.id.slice(0, 64) : `bn-${Date.now()}`,
      title,
      subtitle: typeof req.body?.subtitle === 'string' ? req.body.subtitle.trim().slice(0, 220) : '',
      ctaLabel: typeof req.body?.ctaLabel === 'string' ? req.body.ctaLabel.trim().slice(0, 48) || 'Открыть →' : 'Открыть →',
      target: typeof req.body?.target === 'string' ? req.body.target.slice(0, 48) : 'game:crash',
      theme: typeof req.body?.theme === 'string' ? req.body.theme.slice(0, 24) : 'emerald',
      imageUrl: typeof req.body?.imageUrl === 'string' && req.body.imageUrl.startsWith('/api/uploads/') ? req.body.imageUrl : undefined,
      active: true,
      createdAt: Date.now(),
    };
    runtimeStore.banners = [banner, ...runtimeStore.banners].slice(0, 25);
    saveRuntimeStore();
    res.json({ok: true, banner});
  });

  app.patch('/api/admin/banners/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const target = runtimeStore.banners.find((b) => b.id === id);
    if (!target) {
      res.status(404).json({error: 'Баннер не найден.'});
      return;
    }
    if (typeof req.body?.active === 'boolean') target.active = req.body.active;
    saveRuntimeStore();
    res.json({ok: true, banner: target});
  });

  app.delete('/api/admin/banners/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    runtimeStore.banners = runtimeStore.banners.filter((b) => b.id !== id);
    saveRuntimeStore();
    res.json({ok: true});
  });

  /* ---------- Announcements & Telegram Bot Broadcast API ---------- */
  app.get('/api/announcements', (_req, res) => {
    res.json({
      broadcasts: runtimeStore.broadcasts.slice(0, 20),
      telegramRecipientsCount: knownTelegramUsers.size,
    });
  });

  app.post('/api/admin/broadcast', requireAdmin, async (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 120) : '';
    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 2000) : '';
    const buttonText = typeof req.body?.buttonText === 'string' ? req.body.buttonText.trim().slice(0, 64) : '';
    const buttonUrlRaw = typeof req.body?.buttonUrl === 'string' ? req.body.buttonUrl.trim().slice(0, 300) : '';
    const buttonUrl = buttonUrlRaw && isSafeHttpUrl(buttonUrlRaw) ? buttonUrlRaw : '';
    const sendToTelegram = Boolean(req.body?.sendToTelegram);
    const imageDataUrl = typeof req.body?.imageDataUrl === 'string' ? req.body.imageDataUrl : '';

    if (!text) {
      res.status(400).json({error: 'Введите текст рассылки.'});
      return;
    }

    let uploaded: {imageUrl: string; filePath: string; mime: string} | null = null;
    if (imageDataUrl) {
      const saved = persistImageDataUrl(imageDataUrl, 'broadcast');
      if (!saved.ok) {
        res.status(400).json({error: saved.error});
        return;
      }
      uploaded = {imageUrl: saved.imageUrl, filePath: saved.filePath, mime: saved.mime};
    }

    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const recipients = [...knownTelegramUsers];
    let telegramSent = 0;
    let telegramFailed = 0;

    if (sendToTelegram && token && recipients.length > 0) {
      const caption = title ? `${title}\n\n${text}` : text;
      const replyMarkup =
        buttonText && buttonUrl
          ? {inline_keyboard: [[{text: buttonText, url: buttonUrl}]]}
          : undefined;

      for (const chatId of recipients) {
        try {
          if (uploaded) {
            const bytes = fs.readFileSync(uploaded.filePath);
            const form = new FormData();
            form.append('chat_id', String(chatId));
            form.append('caption', caption.slice(0, 1024));
            if (replyMarkup) form.append('reply_markup', JSON.stringify(replyMarkup));
            form.append('photo', new Blob([bytes], {type: uploaded.mime}), path.basename(uploaded.filePath));
            const r = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
              method: 'POST',
              body: form,
            });
            if (r.ok) telegramSent += 1;
            else telegramFailed += 1;
          } else {
            const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
              method: 'POST',
              headers: {'Content-Type': 'application/json'},
              body: JSON.stringify({
                chat_id: chatId,
                text: caption,
                reply_markup: replyMarkup,
              }),
            });
            if (r.ok) telegramSent += 1;
            else telegramFailed += 1;
          }
        } catch {
          telegramFailed += 1;
        }
      }
    }

    const broadcast: ServerBroadcast = {
      id: `bc-${Date.now()}`,
      title,
      text,
      imageUrl: uploaded?.imageUrl,
      buttonText: buttonText || undefined,
      buttonUrl: buttonUrl || undefined,
      telegramSent,
      telegramFailed,
      createdAt: Date.now(),
    };
    runtimeStore.broadcasts = [broadcast, ...runtimeStore.broadcasts].slice(0, 20);
    saveRuntimeStore();

    res.json({
      ok: true,
      broadcast,
      telegramSent,
      telegramFailed,
      telegramConfigured: Boolean(token),
      totalRecipients: recipients.length,
    });
  });

  app.delete('/api/admin/broadcast/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    runtimeStore.broadcasts = runtimeStore.broadcasts.filter((b) => b.id !== id);
    saveRuntimeStore();
    res.json({ok: true});
  });

  /* ---------- Gemini AI Admin Advisor & Anti-Fraud Insights (Protected) ---------- */
  let lastAiCache: {hash: string; report: unknown; at: number} | null = null;

  app.post('/api/admin/ai-insights', requireAdmin, async (req, res) => {
    const ai = getGeminiClient();
    const groqKey = process.env.GROQ_API_KEY?.trim();
    const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
    if (!ai && !groqKey && !openRouterKey) {
      res.status(503).json({
        error:
          'Задайте GEMINI_API_KEY (aistudio.google.com/apikey) или бесплатный GROQ_API_KEY (console.groq.com/keys) в переменных окружения.',
      });
      return;
    }

    recomputeFraudFlags();
    const snapshot = {
      stats: req.body?.summary ?? req.body?.stats ?? {},
      recentAudit: Array.isArray(req.body?.auditLogs) ? req.body.auditLogs.slice(0, 20) : [],
      gameStats: Array.isArray(req.body?.gameStats) ? req.body.gameStats.slice(0, 12) : [],
      players: Array.isArray(req.body?.players) ? req.body.players.slice(0, 20) : [],
      ticketsOpen: Number(req.body?.summary?.openTicketsCount ?? req.body?.ticketsOpen) || 0,
      pendingWithdrawals: Number(req.body?.summary?.pendingWithdrawals ?? req.body?.pendingWithdrawals) || 0,
      telemetryCount: telemetryByKey.size,
      flaggedAccounts: [...telemetryByKey.values()]
        .filter((t) => t.flagged)
        .map((t) => ({
          handle: t.handle,
          ip: t.ip,
          refCodeUsed: t.refCodeUsed,
          totalDeposited: t.totalDeposited,
          reason: t.flagReason,
        })),
      recentTelemetry: [...telemetryByKey.values()].slice(0, 12).map((t) => ({
        handle: t.handle,
        origin: t.origin,
        isTelegramApp: t.isTelegramApp,
        totalDeposited: t.totalDeposited,
        visitCount: t.visitCount,
        flagged: t.flagged,
      })),
    };

    const snapshotJson = JSON.stringify(snapshot);
    const snapshotHash = crypto.createHash('sha1').update(snapshotJson).digest('hex');
    if (lastAiCache && lastAiCache.hash === snapshotHash && Date.now() - lastAiCache.at < 45_000) {
      res.json(lastAiCache.report);
      return;
    }

    const systemPrompt =
      'Ты — аналитический ИИ-советник владельца платформы Vortex Bet. Пиши строго по-русски, кратко и по делу. ' +
      'Верни строго валидный JSON с ключами: summary (1-2 предложения), alerts (массив объектов {severity: "high"|"medium"|"low", title, detail}), ' +
      'recommendations (массив 3-5 строк-шагов для роста, баланса игр и улучшения работы команды), ' +
      'adminEfficiencyNote (оценка действий админов по логам аудита). Ничего не придумывай сверх данных.';

    try {
      let raw = '{}';

      if (ai) {
        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          store: false,
          generation_config: {
            thinking_level: 'minimal',
          },
          system_instruction: systemPrompt,
          input: snapshotJson,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                summary: {type: 'string'},
                alerts: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      severity: {type: 'string'},
                      title: {type: 'string'},
                      detail: {type: 'string'},
                    },
                    required: ['severity', 'title', 'detail'],
                  },
                },
                recommendations: {
                  type: 'array',
                  items: {type: 'string'},
                },
                adminEfficiencyNote: {type: 'string'},
              },
              required: ['summary', 'alerts', 'recommendations', 'adminEfficiencyNote'],
            },
          },
        });
        raw = interaction.output_text?.trim() || '{}';
      } else {
        const endpoint = groqKey
          ? 'https://api.groq.com/openai/v1/chat/completions'
          : 'https://openrouter.ai/api/v1/chat/completions';
        const apiKey = groqKey || openRouterKey!;
        const model = groqKey ? 'llama-3.3-70b-versatile' : 'meta-llama/llama-3.3-70b-instruct:free';
        const aiResp = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            temperature: 0.2,
            response_format: {type: 'json_object'},
            messages: [
              {role: 'system', content: systemPrompt},
              {role: 'user', content: snapshotJson},
            ],
          }),
        });
        const aiData = (await aiResp.json().catch(() => ({}))) as {
          choices?: Array<{message?: {content?: string}}>;
          error?: {message?: string};
        };
        if (!aiResp.ok) {
          throw new Error(aiData.error?.message || `AI API HTTP ${aiResp.status}`);
        }
        raw = aiData.choices?.[0]?.message?.content?.trim() || '{}';
      }

      const parsed = JSON.parse(raw) as {
        summary?: string;
        alerts?: Array<{severity: string; title: string; detail: string}>;
        recommendations?: string[];
        adminEfficiencyNote?: string;
      };
      const report = {
        summary: parsed.summary || '',
        alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
        adminEfficiencyNote: parsed.adminEfficiencyNote || '',
      };
      lastAiCache = {hash: snapshotHash, report, at: Date.now()};
      res.json(report);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Ошибка обращения к AI API.';
      if (/429|rate|quota|exhausted/i.test(message)) {
        res.status(429).json({
          error: 'Превышен лимит запросов к ИИ. Подождите 30–60 секунд и попробуйте снова.',
        });
        return;
      }
      res.status(502).json({error: message});
    }
  });

  /* ---------- Static Built Bundle (low request count) / Vite Dev Middleware ---------- */
  const distPath = path.resolve(__dirname, 'dist');
  const distIndexPath = path.join(distPath, 'index.html');
  const hasBuiltDist = fs.existsSync(distIndexPath);

  if (isProd || hasBuiltDist) {
    app.use(
      express.static(distPath, {
        maxAge: '365d',
        setHeaders(res, filePath) {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(distIndexPath);
    });
  } else {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vortex Bet server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
