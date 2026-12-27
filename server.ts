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

type StaffRole = 'owner' | 'engineer' | 'admin' | 'moderator' | 'support' | 'player';

interface ServerStaffMember {
  id: string;
  name: string;
  handle: string;
  role: 'engineer' | 'admin' | 'moderator' | 'support';
  accessCode: string;
  createdAt: number;
  lastLoginAt?: number;
}

// Admin session storage (in-memory only; Bearer token never persisted in localStorage)
const adminSessions = new Map<
  string,
  {
    role: StaffRole;
    handle: string;
    name?: string;
    createdAt: number;
    lastSeenAt: number;
  }
>();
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

interface ServerPlayer {
  id: string;
  clientId: string;
  tgId?: number | null;
  photoUrl?: string;
  name: string;
  handle: string;
  avatarColor: string;
  balance: number;
  pendingBalanceDelta: number;
  totalTurnover: number;
  pvpTurnover: number;
  winsCount: number;
  bestWin: number;
  role: StaffRole;
  banned: boolean;
  withdrawFrozen: boolean;
  tgPremiumRefVerified?: boolean;
  nftProfileFriendVerified?: boolean;
  note: string;
  joinedAt: number;
  lastActiveAt: number;
}

interface ServerVoucher {
  id: string;
  code: string;
  rewardStars: number;
  maxUses: number;
  usedCount: number;
  redeemedBy: string[];
  active: boolean;
  createdAt: number;
}

interface ServerSupportMessage {
  id: string;
  sender: 'user' | 'agent' | 'system';
  authorName: string;
  text: string;
  createdAt: number;
  bonusAmount?: number;
}

interface ServerSupportTicket {
  id: string;
  clientId: string;
  subject: string;
  category: string;
  status: 'open' | 'in_progress' | 'resolved';
  linkedTxId?: string;
  userHandle: string;
  isVip?: boolean;
  createdAt: number;
  updatedAt: number;
  unreadByUser: number;
  unreadByAgent: number;
  messages: ServerSupportMessage[];
}

interface ServerGiveawayChannel {
  id: string;
  chatId: string;
  title: string;
  url: string;
}

interface ServerGiveaway {
  id: string;
  title: string;
  prizeStars: number;
  participants: number;
  participantIds: string[];
  endsAt: number;
  status: 'active' | 'finished';
  requiredChannels: ServerGiveawayChannel[];
  createdBy?: string;
  createdAt: number;
}

interface ServerWithdrawal {
  id: string;
  clientId: string;
  playerId: string;
  playerName: string;
  playerHandle: string;
  amount: number;
  method: 'TON' | 'STARS';
  destination: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number;
  processedAt?: number;
  processedBy?: string;
  rejectReason?: string;
}

interface PvpParticipantServer {
  id: string;
  clientId: string;
  name: string;
  handle: string;
  initials: string;
  amount: number;
  color: string;
  team: 'red' | 'blue';
}

interface PvpHistoryServer {
  id: number;
  timestamp: string;
  mode: 'roulette' | 'hockey';
  bank: number;
  winnerName: string;
  winnerColor: string;
  chance: number;
  hash: string;
  participants: number;
}

interface PvpRoomState {
  key: string;
  mode: 'roulette' | 'hockey';
  subMode: 'free' | 'team';
  phase: 'waiting' | 'spinning' | 'winner';
  roundId: number;
  participants: PvpParticipantServer[];
  winnerId: string | null;
  winnerName: string | null;
  winnerColor: string | null;
  winnerBank: number;
  drawSeed: number;
  roundHash: string;
  spinStartAt: number;
  winnerUntilAt: number;
}

interface ServerRtpConfig {
  upgrader: number;
  crash: number;
  mineslot: number;
  pickaxe: number;
  chance: number;
  ufc: number;
}

const DEFAULT_RTP_CONFIG: ServerRtpConfig = {
  upgrader: 90,
  crash: 94,
  mineslot: 94,
  pickaxe: 93,
  chance: 96,
  ufc: 95,
};

function clampRtpValue(val: unknown, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(99, Math.max(50, Math.round(n)));
}

function normalizeRtpConfig(raw: unknown): ServerRtpConfig {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    upgrader: clampRtpValue(obj.upgrader, DEFAULT_RTP_CONFIG.upgrader),
    crash: clampRtpValue(obj.crash, DEFAULT_RTP_CONFIG.crash),
    mineslot: clampRtpValue(obj.mineslot, DEFAULT_RTP_CONFIG.mineslot),
    pickaxe: clampRtpValue(obj.pickaxe, DEFAULT_RTP_CONFIG.pickaxe),
    chance: clampRtpValue(obj.chance, DEFAULT_RTP_CONFIG.chance),
    ufc: clampRtpValue(obj.ufc, DEFAULT_RTP_CONFIG.ufc),
  };
}

function normalizeGiftPrices(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = String(k || '').trim().slice(0, 40);
    const num = Number(v);
    if (key && Number.isFinite(num) && num >= 10 && num <= 1_000_000) {
      out[key] = Math.round(num);
    }
  }
  return out;
}

interface RuntimeStore {
  banners: ServerBanner[];
  broadcasts: ServerBroadcast[];
  telegramUserIds: number[];
  creditedTonTxHashes: string[];
  staffMembers: ServerStaffMember[];
  rolePermissions: Record<'engineer' | 'admin' | 'moderator' | 'support', string[]>;
  claimedAdminHash?: {salt: string; hash: string} | null;
  players: ServerPlayer[];
  vouchers: ServerVoucher[];
  tickets: ServerSupportTicket[];
  giveaways: ServerGiveaway[];
  withdrawals: ServerWithdrawal[];
  pvpHistory: PvpHistoryServer[];
  rtpConfig: ServerRtpConfig;
  giftPrices: Record<string, number>;
  starsPayments: StarsPaymentLog[];
  tonDepositsTotal: number;
}

const TON_MERCHANT_WALLET = 'UQBYVSiSshxqUjBZw9Eme0gpGyy4L06rYi11H4oDYbS5st1v';
const creditedTonTxs = new Set<string>();

const DEFAULT_ROLE_PERMS: Record<'engineer' | 'admin' | 'moderator' | 'support', string[]> = {
  engineer: [
    'analytics',
    'manage_games',
    'view_data',
    'manage_balance',
    'manage_vouchers',
    'handle_tickets',
  ],
  admin: [
    'analytics',
    'manage_balance',
    'ban_players',
    'handle_tickets',
    'manage_withdrawals',
    'manage_banners',
    'manage_vouchers',
    'manage_games',
  ],
  moderator: ['handle_tickets', 'ban_players', 'manage_balance'],
  support: ['handle_tickets'],
};

const DEFAULT_STAFF: ServerStaffMember[] = [];

function generateStaffCode(
  role: 'engineer' | 'admin' | 'moderator' | 'support',
  existingCodes?: Set<string>
): string {
  const prefix =
    role === 'engineer' ? 'ENG' : role === 'admin' ? 'ADM' : role === 'moderator' ? 'MOD' : 'SUP';
  for (let i = 0; i < 20; i++) {
    const code = `${prefix}-${crypto.randomInt(100000, 1000000)}`;
    if (!existingCodes || !existingCodes.has(code)) return code;
  }
  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function ensureDataDirs() {
  fs.mkdirSync(UPLOADS_DIR, {recursive: true});
}

function loadRuntimeStore(): RuntimeStore {
  const empty: RuntimeStore = {
    banners: [],
    broadcasts: [],
    telegramUserIds: [],
    creditedTonTxHashes: [],
    staffMembers: [...DEFAULT_STAFF],
    rolePermissions: {...DEFAULT_ROLE_PERMS},
    claimedAdminHash: null,
    players: [],
    vouchers: [],
    tickets: [],
    giveaways: [],
    withdrawals: [],
    pvpHistory: [],
    rtpConfig: {...DEFAULT_RTP_CONFIG},
    giftPrices: {},
    starsPayments: [],
    tonDepositsTotal: 0,
  };
  try {
    ensureDataDirs();
    if (!fs.existsSync(STORE_FILE)) {
      return empty;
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
    const staff = Array.isArray(parsed.staffMembers) ? parsed.staffMembers : [];
    const perms = parsed.rolePermissions && typeof parsed.rolePermissions === 'object'
      ? {
          engineer: Array.isArray(parsed.rolePermissions.engineer) ? parsed.rolePermissions.engineer : DEFAULT_ROLE_PERMS.engineer,
          admin: Array.isArray(parsed.rolePermissions.admin) ? parsed.rolePermissions.admin : DEFAULT_ROLE_PERMS.admin,
          moderator: Array.isArray(parsed.rolePermissions.moderator) ? parsed.rolePermissions.moderator : DEFAULT_ROLE_PERMS.moderator,
          support: Array.isArray(parsed.rolePermissions.support) ? parsed.rolePermissions.support : DEFAULT_ROLE_PERMS.support,
        }
      : {...DEFAULT_ROLE_PERMS};
    if (
      parsed.claimedAdminHash &&
      typeof parsed.claimedAdminHash.salt === 'string' &&
      typeof parsed.claimedAdminHash.hash === 'string'
    ) {
      claimedAdminHash = parsed.claimedAdminHash;
    }

    return {
      banners: Array.isArray(parsed.banners) ? parsed.banners : [],
      broadcasts: Array.isArray(parsed.broadcasts) ? parsed.broadcasts : [],
      telegramUserIds: ids,
      creditedTonTxHashes: hashes,
      staffMembers: staff,
      rolePermissions: perms,
      claimedAdminHash,
      players: Array.isArray(parsed.players) ? parsed.players : [],
      vouchers: Array.isArray(parsed.vouchers) ? parsed.vouchers : [],
      tickets: Array.isArray(parsed.tickets) ? parsed.tickets : [],
      giveaways: Array.isArray(parsed.giveaways) ? parsed.giveaways : [],
      withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : [],
      pvpHistory: Array.isArray(parsed.pvpHistory) ? parsed.pvpHistory : [],
      rtpConfig: normalizeRtpConfig(parsed.rtpConfig),
      giftPrices: normalizeGiftPrices(parsed.giftPrices),
      starsPayments: Array.isArray(parsed.starsPayments) ? parsed.starsPayments : [],
      tonDepositsTotal: Number(parsed.tonDepositsTotal) || 0,
    };
  } catch {
    return empty;
  }
}

const runtimeStore: RuntimeStore = loadRuntimeStore();
if (runtimeStore.starsPayments.length > 0) {
  recentPayments.push(...runtimeStore.starsPayments.slice(0, 100));
}

function saveRuntimeStore() {
  try {
    ensureDataDirs();
    runtimeStore.telegramUserIds = [...knownTelegramUsers];
    runtimeStore.creditedTonTxHashes = [...creditedTonTxs].slice(-500);
    runtimeStore.claimedAdminHash = claimedAdminHash;
    const tmpFile = `${STORE_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(runtimeStore, null, 2), 'utf8');
    fs.renameSync(tmpFile, STORE_FILE);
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

function issueAdminToken(role: StaffRole = 'owner', handle = '@owner', name = 'Владелец'): string {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  adminSessions.set(token, {role, handle, name, createdAt: now, lastSeenAt: now});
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
  (req as any).adminSession = sess;
  next();
}

function requireOwner(req: express.Request, res: express.Response, next: express.NextFunction) {
  requireAdmin(req, res, () => {
    const sess = (req as any).adminSession;
    if (sess?.role !== 'owner') {
      res.status(403).json({error: 'Данное действие разрешено только Владельцу платформы.'});
      return;
    }
    next();
  });
}

function requirePerm(perm: string) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    requireAdmin(req, res, () => {
      const sess = (req as any).adminSession;
      if (sess?.role === 'owner') return next();
      const perms = runtimeStore.rolePermissions[sess?.role as 'engineer' | 'admin' | 'moderator' | 'support'] || [];
      if (!perms.includes(perm)) {
        res.status(403).json({error: `Доступ запрещён: у роли «${sess?.role}» нет права «${perm}».`});
        return;
      }
      next();
    });
  };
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
    saveRuntimeStore();
    const token = issueAdminToken('owner', '@owner', 'Владелец');
    res.json({
      ok: true,
      token,
      role: 'owner',
      handle: '@owner',
      name: 'Владелец',
      rolePermissions: runtimeStore.rolePermissions,
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const ip = extractClientIp(req);
    const now = Date.now();
    const attempt = loginAttempts.get(ip);
    if (attempt && now < attempt.resetAt && attempt.count >= 10) {
      res.status(429).json({error: 'Слишком много попыток входа. Подождите 60 секунд.'});
      return;
    }

    const raw = typeof req.body?.password === 'string' ? req.body.password : '';
    const password = raw.trim();
    if (!password) {
      res.status(400).json({error: 'Введите код доступа.'});
      return;
    }

    const recordFailure = () => {
      const cur = loginAttempts.get(ip);
      if (!cur || now >= cur.resetAt) {
        loginAttempts.set(ip, {count: 1, resetAt: now + 60_000});
      } else {
        cur.count += 1;
      }
    };

    // 1. Check Owner access
    const envPass = process.env.ADMIN_ACCESS_PASSWORD?.trim();
    const isOwner = envPass ? safeCompare(password, envPass) : verifyClaimedPasscode(password);
    if (isOwner) {
      loginAttempts.delete(ip);
      const token = issueAdminToken('owner', '@owner', 'Владелец');
      res.json({
        ok: true,
        token,
        role: 'owner',
        handle: '@owner',
        name: 'Владелец',
        rolePermissions: runtimeStore.rolePermissions,
      });
      return;
    }

    // 2. Check Staff personal access code (e.g., ENG-419203, SUP-728143, MOD-394218, ADM-518294)
    const upper = password.toUpperCase().replace(/\s+/g, '-');
    const upperNoDash = upper.replace(/-/g, '');
    const staff = runtimeStore.staffMembers.find((s) => {
      const sCode = s.accessCode.toUpperCase();
      return safeCompare(sCode, upper) || safeCompare(sCode.replace(/-/g, ''), upperNoDash);
    });

    if (staff) {
      loginAttempts.delete(ip);
      staff.lastLoginAt = Date.now();
      saveRuntimeStore();
      const token = issueAdminToken(staff.role, staff.handle, staff.name);
      res.json({
        ok: true,
        token,
        role: staff.role,
        handle: staff.handle,
        name: staff.name,
        rolePermissions: runtimeStore.rolePermissions,
      });
      return;
    }

    recordFailure();
    res.status(403).json({error: 'Неверный код доступа или персональный код сотрудника.'});
  });

  app.post('/api/admin/logout', (req, res) => {
    const header = req.headers.authorization || '';
    if (header.startsWith('Bearer ')) {
      adminSessions.delete(header.slice(7).trim());
    }
    res.json({ok: true});
  });

  const loginAttempts = new Map<string, {count: number; resetAt: number}>();
  function revokeStaffSessions(handle: string) {
    const target = handle.toLowerCase();
    for (const [tok, sess] of adminSessions.entries()) {
      if (sess.role !== 'owner' && sess.handle.toLowerCase() === target) {
        adminSessions.delete(tok);
      }
    }
  }

  app.get('/api/admin/me', requireAdmin, (req, res) => {
    const sess = (req as any).adminSession;
    res.json({
      ok: true,
      role: sess.role,
      handle: sess.handle,
      name: sess.name || '',
      rolePermissions: runtimeStore.rolePermissions,
    });
  });

  /* ---------- Staff Members & Personal Access Codes API ---------- */
  app.get('/api/admin/staff', requireOwner, (_req, res) => {
    res.json({
      ok: true,
      staff: runtimeStore.staffMembers,
      isOwner: true,
      rolePermissions: runtimeStore.rolePermissions,
    });
  });

  app.post('/api/admin/staff', requireOwner, (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 80) : '';
    const rawHandle = typeof req.body?.handle === 'string' ? req.body.handle.trim().slice(0, 64) : '';
    const handle = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`;
    const role = (['engineer', 'admin', 'moderator', 'support'] as const).includes(req.body?.role)
      ? (req.body.role as 'engineer' | 'admin' | 'moderator' | 'support')
      : 'support';

    if (!name || handle.length < 2) {
      res.status(400).json({error: 'Укажите имя и Telegram @username сотрудника.'});
      return;
    }

    const existingCodes = new Set(runtimeStore.staffMembers.map((s) => s.accessCode));
    const existing = runtimeStore.staffMembers.find(
      (s) => s.handle.toLowerCase() === handle.toLowerCase()
    );
    if (existing) {
      const roleChanged = existing.role !== role;
      existing.name = name;
      existing.role = role;
      if (roleChanged) {
        existing.accessCode = generateStaffCode(role, existingCodes);
        revokeStaffSessions(existing.handle);
      }
      saveRuntimeStore();
      res.json({ok: true, staffMember: existing, updated: true, codeRegenerated: roleChanged});
      return;
    }

    const newStaff: ServerStaffMember = {
      id: `staff-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      name,
      handle,
      role,
      accessCode: generateStaffCode(role, existingCodes),
      createdAt: Date.now(),
    };

    runtimeStore.staffMembers.unshift(newStaff);
    saveRuntimeStore();
    res.json({ok: true, staffMember: newStaff, created: true});
  });

  app.post('/api/admin/staff/:id/regenerate-code', requireOwner, (req, res) => {
    const id = String(req.params.id || '');
    const staff = runtimeStore.staffMembers.find((s) => s.id === id);
    if (!staff) {
      res.status(404).json({error: 'Сотрудник не найден.'});
      return;
    }
    const existingCodes = new Set(runtimeStore.staffMembers.map((s) => s.accessCode));
    staff.accessCode = generateStaffCode(staff.role, existingCodes);
    revokeStaffSessions(staff.handle);
    saveRuntimeStore();
    res.json({ok: true, staffMember: staff, newCode: staff.accessCode});
  });

  app.delete('/api/admin/staff/:id', requireOwner, (req, res) => {
    const id = String(req.params.id || '');
    const decoded = decodeURIComponent(id).toLowerCase();
    const target = runtimeStore.staffMembers.find(
      (s) => s.id === id || s.handle.toLowerCase() === decoded
    );
    if (target) {
      revokeStaffSessions(target.handle);
    }
    runtimeStore.staffMembers = runtimeStore.staffMembers.filter(
      (s) => s.id !== id && s.handle.toLowerCase() !== decoded
    );
    saveRuntimeStore();
    res.json({ok: true});
  });

  const ALLOWED_PERMS = new Set([
    'analytics',
    'manage_balance',
    'ban_players',
    'handle_tickets',
    'manage_withdrawals',
    'manage_banners',
    'manage_vouchers',
    'manage_games',
    'view_data',
    'assign_roles',
  ]);

  app.post('/api/admin/role-permissions', requireOwner, (req, res) => {
    const role = req.body?.role;
    const perms = req.body?.permissions;
    if ((role === 'engineer' || role === 'admin' || role === 'moderator' || role === 'support') && Array.isArray(perms)) {
      const typedRole = role as 'engineer' | 'admin' | 'moderator' | 'support';
      runtimeStore.rolePermissions[typedRole] = perms
        .map((p: unknown) => String(p))
        .filter((p: string) => ALLOWED_PERMS.has(p));
      saveRuntimeStore();
      res.json({ok: true, rolePermissions: runtimeStore.rolePermissions});
      return;
    }
    res.status(400).json({error: 'Некорректные параметры матрицы прав.'});
  });

  /* ---------- Shared Telegram Update Handler & Long-Polling Fallback ---------- */
  type TgUpdate = {
    update_id?: number;
    pre_checkout_query?: {id: string; total_amount: number; currency?: string; invoice_payload: string};
    message?: {
      text?: string;
      chat?: {id?: number};
      from?: {id?: number; username?: string};
      successful_payment?: {total_amount: number; invoice_payload: string; telegram_payment_charge_id?: string};
    };
  };

  let tgPollingActive = false;
  let tgPollingStopped = false;
  let tgPollingOffset = 0;
  let tgLastPollCheckAt = 0;
  let tgLastPollError = '';
  let tgMode: 'idle' | 'webhook' | 'polling' = 'idle';
  let tgWebhookUrl = '';
  const processedPreCheckoutIds = new Set<string>();

  function getDefaultMiniAppUrl(req?: express.Request): string {
    const envUrl = (
      process.env.APP_URL ||
      process.env.RENDER_EXTERNAL_URL ||
      process.env.PUBLIC_URL ||
      ''
    )
      .trim()
      .replace(/\/+$/, '');
    if (envUrl) return envUrl;
    if (req) {
      const fwdHost = req.headers['x-forwarded-host'];
      const host = typeof fwdHost === 'string' && fwdHost ? fwdHost.split(',')[0].trim() : req.headers.host;
      if (host && !/localhost|127\.0\.0\.1/i.test(host)) return `https://${host}`;
    }
    return 'https://ais-pre-zaz4ixjipwi5lhfodlngjj-604394960800.asia-east1.run.app';
  }

  function isCookieGatedHost(url: string): boolean {
    if (!url) return false;
    return /ais-(dev|pre)-[^/]+\.run\.app/i.test(url);
  }

  async function processTelegramUpdate(update: TgUpdate, token: string, miniAppUrl: string) {
    if (update?.pre_checkout_query) {
      const pq = update.pre_checkout_query;
      if (!processedPreCheckoutIds.has(pq.id)) {
        processedPreCheckoutIds.add(pq.id);
        if (processedPreCheckoutIds.size > 500) {
          const first = processedPreCheckoutIds.values().next().value;
          if (first) processedPreCheckoutIds.delete(first);
        }
        const match = /^stars_dep_\d+_(\d+)$/.exec(typeof pq.invoice_payload === 'string' ? pq.invoice_payload : '');
        const expectedAmount = match ? Number(match[1]) : 0;
        const validAmount = Number.isFinite(pq.total_amount) && pq.total_amount > 0;
        const validCurrency = !pq.currency || pq.currency === 'XTR';
        const approve = validAmount && validCurrency && Boolean(match) && pq.total_amount === expectedAmount;
        await fetch(`https://api.telegram.org/bot${token}/answerPreCheckoutQuery`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(
            approve
              ? {pre_checkout_query_id: pq.id, ok: true}
              : {pre_checkout_query_id: pq.id, ok: false, error_message: 'Некорректные параметры счёта.'}
          ),
          signal: AbortSignal.timeout(5000),
        }).catch(() => {});
      }
    }
    if (update?.message?.from?.id && Number.isFinite(update.message.from.id)) {
      knownTelegramUsers.add(Number(update.message.from.id));
      saveRuntimeStore();
    }
    if (update?.message?.text && update.message.text.trim().startsWith('/start')) {
      const chatId = update.message.chat?.id ?? update.message.from?.id;
      if (chatId) {
        await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            chat_id: chatId,
            text:
              '🎁💎 Vortex Bet — NFT-подарки за игру!\n\n' +
              'Каждые 24 часа — бесплатный кейс. Внутри: ракетка, мины, кирка, апгрейдер, UFC и PvP-колесо.',
            reply_markup: {
              inline_keyboard: [[{text: '🎮 Играть', web_app: {url: miniAppUrl}}]],
            },
          }),
          signal: AbortSignal.timeout(5000),
        }).catch(() => {});
      }
    }
    if (update?.message?.successful_payment) {
      const pay = update.message.successful_payment;
      const paymentId = pay.telegram_payment_charge_id || `pay_${Date.now()}`;
      if (!recentPayments.some((p) => p.id === paymentId)) {
        const entry: StarsPaymentLog = {
          id: paymentId,
          tgUserId: update.message.from?.id ?? null,
          handle: update.message.from?.username ? `@${update.message.from.username}` : 'tg_user',
          amountStars: Number(pay.total_amount) || 0,
          payload: pay.invoice_payload,
          createdAt: Date.now(),
        };
        recentPayments.unshift(entry);
        if (recentPayments.length > 100) recentPayments.length = 100;
        runtimeStore.starsPayments = recentPayments.slice(0, 200);
        saveRuntimeStore();
      }
    }
  }

  async function runTelegramPollLoop(token: string) {
    while (!tgPollingStopped && tgPollingActive) {
      try {
        const resp = await fetch(
          `https://api.telegram.org/bot${token}/getUpdates?offset=${tgPollingOffset}&timeout=20&allowed_updates=${encodeURIComponent(
            JSON.stringify(['message', 'pre_checkout_query'])
          )}`,
          {signal: AbortSignal.timeout(27000)}
        );
        if (resp.status === 409) {
          tgLastPollError = 'Conflict (другой процесс опрашивает бота)';
          await new Promise((r) => setTimeout(r, 15000));
          continue;
        }
        const data = (await resp.json().catch(() => ({}))) as {
          ok?: boolean;
          result?: TgUpdate[];
          description?: string;
        };
        if (!resp.ok || !data.ok || !Array.isArray(data.result)) {
          tgLastPollError = data.description || `HTTP ${resp.status}`;
          await new Promise((r) => setTimeout(r, 5000));
          continue;
        }
        tgLastPollError = '';
        const miniAppUrl = getDefaultMiniAppUrl();
        for (const upd of data.result) {
          if (typeof upd.update_id === 'number') {
            tgPollingOffset = Math.max(tgPollingOffset, upd.update_id + 1);
          }
          // Process pre_checkout_query immediately in parallel so Telegram never waits
          void processTelegramUpdate(upd, token, miniAppUrl);
        }
      } catch (err) {
        tgLastPollError = err instanceof Error ? err.message : 'poll error';
        await new Promise((r) => setTimeout(r, 2500));
      }
    }
  }

  async function ensureTelegramUpdatesReady(force = false) {
    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
    if (!token) {
      tgMode = 'idle';
      return;
    }
    const now = Date.now();
    if (!force && tgPollingActive) return;
    if (!force && now - tgLastPollCheckAt < 15000) return;
    tgLastPollCheckAt = now;

    try {
      const publicUrl = getDefaultMiniAppUrl();
      if (force && publicUrl && !isCookieGatedHost(publicUrl)) {
        void fetch(`https://api.telegram.org/bot${token}/setChatMenuButton`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            menu_button: {
              type: 'web_app',
              text: '🎮 Играть',
              web_app: {url: publicUrl},
            },
          }),
          signal: AbortSignal.timeout(4000),
        }).catch(() => {});
      }
      const infoResp = await fetch(`https://api.telegram.org/bot${token}/getWebhookInfo`, {
        signal: AbortSignal.timeout(4000),
      });
      const info = (await infoResp.json().catch(() => ({}))) as {
        ok?: boolean;
        result?: {url?: string; last_error_message?: string; pending_update_count?: number};
      };
      const currentUrl = info.result?.url || '';
      const lastErr = info.result?.last_error_message || '';
      tgWebhookUrl = currentUrl;

      const needsPolling =
        !currentUrl ||
        isCookieGatedHost(currentUrl) ||
        /302|wrong response|connection|timeout/i.test(lastErr);

      if (needsPolling) {
        if (currentUrl) {
          await fetch(`https://api.telegram.org/bot${token}/deleteWebhook`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({drop_pending_updates: false}),
            signal: AbortSignal.timeout(4000),
          }).catch(() => {});
          tgWebhookUrl = '';
        }
        tgMode = 'polling';
        if (!tgPollingActive) {
          tgPollingActive = true;
          tgPollingStopped = false;
          void runTelegramPollLoop(token);
        }
      } else {
        tgMode = 'webhook';
      }
    } catch {
      // ignore transient network check error
    }
  }

  /* ---------- Fast Telegram Stars Invoice Creation Route ---------- */
  app.post('/api/telegram/create-invoice', async (req, res) => {
    const amount = Math.round(Number(req.body?.amount) || 0);
    if (amount <= 0) {
      res.status(400).json({error: 'Сумма должна быть больше 0.'});
      return;
    }
    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
    if (!token) {
      // Fast fallback for preview / demo mode when bot token is not yet configured
      res.json({
        ok: true,
        testMode: true,
        invoiceUrl: `https://t.me/$stars_preview_${amount}`,
      });
      return;
    }

    // Ensure pre_checkout_query listener (polling or public webhook) is active before user taps Pay
    void ensureTelegramUpdatesReady(false);

    try {
      const resp = await fetch(`https://api.telegram.org/bot${token}/createInvoiceLink`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          title: `Пополнение ${amount} Stars`,
          description: `Пополнение баланса аккаунта Vortex Bet на ${amount} Telegram Stars`,
          payload: `stars_dep_${Date.now()}_${amount}`,
          currency: 'XTR',
          prices: [{label: `${amount} Stars`, amount}],
        }),
        signal: AbortSignal.timeout(3500),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        result?: string;
        description?: string;
      };
      if (data.ok && data.result) {
        res.json({ok: true, invoiceUrl: data.result});
      } else {
        res.status(400).json({error: data.description || 'Не удалось создать счёт Telegram Stars.'});
      }
    } catch {
      res.status(504).json({error: 'Превышено время ожидания ответа от Telegram.'});
    }
  });

  app.get('/api/admin/telegram-status', requireOwner, async (_req, res) => {
    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
    if (!token) {
      res.json({ok: false, configured: false, mode: 'idle'});
      return;
    }
    try {
      const r = await fetch(`https://api.telegram.org/bot${token}/getWebhookInfo`, {
        signal: AbortSignal.timeout(4000),
      });
      const info = await r.json().catch(() => ({}));
      res.json({
        ok: true,
        configured: true,
        mode: tgMode,
        pollingActive: tgPollingActive,
        lastPollError: tgLastPollError,
        webhookInfo: (info as {result?: unknown}).result ?? null,
      });
    } catch {
      res.status(502).json({ok: false, error: 'Не удалось проверить статус Telegram API.'});
    }
  });

  app.post('/api/telegram/webhook', async (req, res) => {
    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const update = req.body as TgUpdate;
    try {
      if (token && update) {
        await processTelegramUpdate(update, token, getDefaultMiniAppUrl(req));
      }
    } catch {
      // Acknowledge webhook so Telegram doesn't flood retries
    }
    res.json({ok: true});
  });

  app.post('/api/admin/telegram-webhook', requireOwner, async (req, res) => {
    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
    if (!token) {
      res.status(503).json({error: 'TELEGRAM_BOT_TOKEN не задан в Settings → Secrets.'});
      return;
    }
    const rawAppUrl = typeof req.body?.appUrl === 'string' ? req.body.appUrl.trim() : '';
    const baseUrl =
      (rawAppUrl && isSafeHttpUrl(rawAppUrl) ? rawAppUrl.replace(/\/+$/, '') : '') ||
      getDefaultMiniAppUrl(req);
    if (!baseUrl) {
      res.status(400).json({error: 'Не удалось определить URL сервера.'});
      return;
    }

    try {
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
        signal: AbortSignal.timeout(4000),
      }).catch(() => {});

      if (isCookieGatedHost(baseUrl)) {
        // AI Studio dev/pre domains redirect external POSTs to /__cookie_check.html — use instant long polling
        await ensureTelegramUpdatesReady(true);
        res.json({
          ok: true,
          mode: 'polling',
          appUrl: baseUrl,
          webhookUrl: '',
        });
        return;
      }

      tgPollingActive = false;
      tgPollingStopped = true;
      const whResp = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          url: `${baseUrl}/api/telegram/webhook`,
          allowed_updates: ['message', 'pre_checkout_query'],
        }),
        signal: AbortSignal.timeout(5000),
      });
      const whData = (await whResp.json()) as {ok?: boolean; description?: string};
      if (!whResp.ok || !whData.ok) {
        res.status(502).json({error: whData.description || 'Telegram отклонил setWebhook.'});
        return;
      }
      tgMode = 'webhook';
      tgWebhookUrl = `${baseUrl}/api/telegram/webhook`;
      res.json({ok: true, mode: 'webhook', webhookUrl: tgWebhookUrl, appUrl: baseUrl});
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
      const resp = await fetch(url, {signal: AbortSignal.timeout(3500)});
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
      runtimeStore.tonDepositsTotal =
        Math.round(((runtimeStore.tonDepositsTotal || 0) + amountStars) * 100) / 100;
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
  app.get('/api/admin/telemetry', requirePerm('view_data'), (_req, res) => {
    recomputeFraudFlags();
    const entries = [...telemetryByKey.values()].sort((a, b) => b.lastSeenAt - a.lastSeenAt);
    res.json({
      entries,
      payments: recentPayments.length > 0 ? recentPayments : runtimeStore.starsPayments,
      telegramRecipientsCount: knownTelegramUsers.size,
    });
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

  app.post('/api/admin/banner-upload', requirePerm('manage_banners'), (req, res) => {
    const dataUrl = typeof req.body?.imageDataUrl === 'string' ? req.body.imageDataUrl : '';
    const saved = persistImageDataUrl(dataUrl, 'banner');
    if (!saved.ok) {
      res.status(400).json({error: saved.error});
      return;
    }
    res.json({ok: true, imageUrl: saved.imageUrl});
  });

  app.post('/api/admin/banners', requirePerm('manage_banners'), (req, res) => {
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

  app.patch('/api/admin/banners/:id', requirePerm('manage_banners'), (req, res) => {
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

  app.delete('/api/admin/banners/:id', requirePerm('manage_banners'), (req, res) => {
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

  app.post('/api/admin/broadcast', requirePerm('manage_banners'), async (req, res) => {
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

  app.delete('/api/admin/broadcast/:id', requirePerm('manage_banners'), (req, res) => {
    const id = String(req.params.id || '');
    runtimeStore.broadcasts = runtimeStore.broadcasts.filter((b) => b.id !== id);
    saveRuntimeStore();
    res.json({ok: true});
  });

  /* ---------- Server-Truth Bot Finance & Telegram Balance API ---------- */
  let tgStarBalanceCache: {
    amount: number | null;
    error?: string;
    at: number;
  } = {amount: null, at: 0};

  async function fetchTelegramBotStarBalance(force = false): Promise<{
    telegramConnected: boolean;
    telegramBotStarBalance: number | null;
    telegramBotError?: string;
  }> {
    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
    if (!token) {
      return {
        telegramConnected: false,
        telegramBotStarBalance: null,
        telegramBotError: 'TELEGRAM_BOT_TOKEN не настроен',
      };
    }
    const now = Date.now();
    if (!force && tgStarBalanceCache.at > 0 && now - tgStarBalanceCache.at < 15_000) {
      return {
        telegramConnected: true,
        telegramBotStarBalance: tgStarBalanceCache.amount,
        telegramBotError: tgStarBalanceCache.error,
      };
    }
    try {
      const resp = await fetch(`https://api.telegram.org/bot${token}/getMyStarBalance`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        signal: AbortSignal.timeout(4500),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        result?: {amount?: number; nanostar_amount?: number};
        description?: string;
      };
      if (resp.ok && data.ok && typeof data.result?.amount === 'number') {
        const nano = Number(data.result.nanostar_amount || 0) / 1e9;
        const exact = Math.round((data.result.amount + nano) * 100) / 100;
        tgStarBalanceCache = {amount: exact, at: now};
        return {
          telegramConnected: true,
          telegramBotStarBalance: exact,
        };
      }
      const errMsg = data.description || `HTTP ${resp.status}`;
      tgStarBalanceCache = {amount: null, error: errMsg, at: now};
      return {
        telegramConnected: true,
        telegramBotStarBalance: null,
        telegramBotError: errMsg,
      };
    } catch {
      const errMsg = 'Таймаут запроса к Telegram Bot API';
      tgStarBalanceCache = {amount: null, error: errMsg, at: now};
      return {
        telegramConnected: true,
        telegramBotStarBalance: null,
        telegramBotError: errMsg,
      };
    }
  }

  async function computeBotFinance(forceRefreshTg = false) {
    const tg = await fetchTelegramBotStarBalance(forceRefreshTg);
    const payments = runtimeStore.starsPayments || [];
    const telegramStarIncomeTracked =
      Math.round(payments.reduce((s, p) => s + (Number(p.amountStars) || 0), 0) * 100) / 100;
    const tonDepositsTotal = Math.round((runtimeStore.tonDepositsTotal || 0) * 100) / 100;
    const approvedWithdrawalsTotal =
      Math.round(
        runtimeStore.withdrawals
          .filter((w) => w.status === 'approved')
          .reduce((s, w) => s + (Number(w.amount) || 0), 0) * 100,
      ) / 100;
    const pendingList = runtimeStore.withdrawals.filter((w) => w.status === 'pending');
    const pendingWithdrawalsTotal =
      Math.round(pendingList.reduce((s, w) => s + (Number(w.amount) || 0), 0) * 100) / 100;
    const playersHeldStars =
      Math.round(
        runtimeStore.players.reduce((s, p) => s + (Number(p.balance) || 0), 0) * 100,
      ) / 100;
    const serverTotalTurnover =
      Math.round(
        runtimeStore.players.reduce((s, p) => s + (Number(p.totalTurnover) || 0), 0) * 100,
      ) / 100;
    const netBotCashflowStars =
      Math.round((telegramStarIncomeTracked + tonDepositsTotal - approvedWithdrawalsTotal) * 100) / 100;

    return {
      telegramConnected: tg.telegramConnected,
      telegramBotStarBalance: tg.telegramBotStarBalance,
      telegramBotError: tg.telegramBotError,
      telegramStarIncomeTracked,
      starsPaymentsCount: payments.length,
      tonDepositsTotal,
      approvedWithdrawalsTotal,
      pendingWithdrawalsTotal,
      pendingWithdrawalsCount: pendingList.length,
      playersHeldStars,
      playersCount: runtimeStore.players.length,
      serverTotalTurnover,
      netBotCashflowStars,
      updatedAt: Date.now(),
    };
  }

  app.get('/api/admin/finance', requirePerm('analytics'), async (req, res) => {
    const force = req.query.refresh === '1' || req.query.refresh === 'true';
    const finance = await computeBotFinance(force);
    res.json({
      ok: true,
      finance,
      recentPayments: (runtimeStore.starsPayments || []).slice(0, 50),
    });
  });

  /* ---------- Gemini AI Admin Advisor & Anti-Fraud Insights (Strictly Grounded) ---------- */
  let lastAiCache: {hash: string; report: unknown; at: number} | null = null;

  app.post('/api/admin/ai-insights', requirePerm('analytics'), async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY не настроен в Settings → Secrets.',
      });
      return;
    }

    recomputeFraudFlags();
    const botFinance = await computeBotFinance(false);
    const snapshot = {
      botFinance,
      recentStarsPayments: (runtimeStore.starsPayments || []).slice(0, 20),
      players: runtimeStore.players.slice(0, 40).map((p) => ({
        handle: p.handle,
        role: p.role,
        balance: p.balance,
        turnover: p.totalTurnover,
        pvpTurnover: p.pvpTurnover,
        banned: p.banned,
        withdrawFrozen: p.withdrawFrozen,
      })),
      ticketsOpen: runtimeStore.tickets.filter((t) => t.status !== 'resolved').length,
      ticketsTotal: runtimeStore.tickets.length,
      recentWithdrawals: runtimeStore.withdrawals.slice(0, 20).map((w) => ({
        handle: w.playerHandle,
        amount: w.amount,
        method: w.method,
        status: w.status,
      })),
      activeVouchers: runtimeStore.vouchers.filter((v) => v.active).length,
      activeGiveaways: runtimeStore.giveaways.filter((g) => g.status === 'active').length,
      rtpConfig: runtimeStore.rtpConfig,
      recentAudit: Array.isArray(req.body?.auditLogs) ? req.body.auditLogs.slice(0, 20) : [],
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
    if (lastAiCache && lastAiCache.hash === snapshotHash && Date.now() - lastAiCache.at < 30_000) {
      res.json(lastAiCache.report);
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        generation_config: {
          thinking_level: 'minimal',
        },
        system_instruction:
          'Ты — строгий финансовый и антифрод-аналитик владельца платформы Vortex Stars. Отвечай строго по-русски. ' +
          'Опирайся ИСКЛЮЧИТЕЛЬНО на факты и числа из JSON snapshot. ' +
          'КРИТИЧЕСКОЕ ПРАВИЛО: называй ТОЛЬКО те цифры, ники, балансы и суммы, которые буквально записаны в snapshot.botFinance, snapshot.players, snapshot.recentStarsPayments и snapshot.flaggedAccounts. ' +
          'Если значения равны 0 или списки пусты (например 0 Stars пополнений, null баланс бота, 0 игроков, 0 выводов или 0 тикетов), прямо напиши «0 Stars» / «данных пока нет». ' +
          'КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНО придумывать, додумывать, предполагать или округлять вверх суммы дохода, депозитов, балансов, выводов или имена игроков, которых нет в JSON. ' +
          'Верни JSON строго по схеме: summary (1-2 точных предложения с цифрами из snapshot.botFinance), ' +
          'alerts (массив реальных рисков только при наличии фактов в snapshot), ' +
          'recommendations (3-4 практических шага на основе реальной картины в snapshot), ' +
          'adminEfficiencyNote (фактическая оценка по ticketsOpen, pendingWithdrawalsCount и recentAudit; если аудит пуст — так и напиши).',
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

      const raw = interaction.output_text?.trim() || '{}';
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
      const message = err instanceof Error ? err.message : 'Ошибка обращения к Gemini API.';
      if (/429|rate|quota|exhausted/i.test(message)) {
        res.status(429).json({
          error: 'Превышен лимит запросов к ИИ. Подождите 30–60 секунд и попробуйте снова.',
        });
        return;
      }
      res.status(502).json({error: message});
    }
  });

  /* ---------- Shared Persistent Players DB ---------- */
  const cleanStr = (v: unknown, max = 120): string =>
    typeof v === 'string' ? v.trim().slice(0, max) : '';

  const cleanHandle = (v: unknown): string => {
    const raw = cleanStr(v, 64).replace(/\s+/g, '_');
    if (!raw) return '@player';
    return raw.startsWith('@') ? raw : `@${raw}`;
  };

  const AVATAR_COLORS = [
    'from-[#19f0a4] to-teal-800',
    'from-sky-500 to-indigo-800',
    'from-purple-500 to-fuchsia-800',
    'from-amber-500 to-orange-800',
    'from-rose-500 to-red-800',
  ];

  function findOrCreatePlayerByClient(input: {
    clientId: string;
    tgId?: number | null;
    name?: string;
    handle?: string;
    photoUrl?: string;
  }): ServerPlayer {
    const now = Date.now();
    const cid = input.clientId.slice(0, 80);
    let player = runtimeStore.players.find(
      (p) =>
        p.clientId === cid ||
        (input.tgId && p.tgId && Number(p.tgId) === Number(input.tgId))
    );
    if (!player) {
      player = {
        id: `pl-${crypto.randomBytes(5).toString('hex')}`,
        clientId: cid,
        tgId: input.tgId || null,
        photoUrl: input.photoUrl || undefined,
        name: cleanStr(input.name, 80) || 'Игрок',
        handle: cleanHandle(input.handle),
        avatarColor: AVATAR_COLORS[runtimeStore.players.length % AVATAR_COLORS.length],
        balance: 0,
        pendingBalanceDelta: 0,
        totalTurnover: 0,
        pvpTurnover: 0,
        winsCount: 0,
        bestWin: 0,
        role: 'player',
        banned: false,
        withdrawFrozen: false,
        tgPremiumRefVerified: false,
        nftProfileFriendVerified: false,
        note: '',
        joinedAt: now,
        lastActiveAt: now,
      };
      runtimeStore.players.unshift(player);
    }
    return player;
  }

  app.post('/api/sync/profile', (req, res) => {
    const clientId = cleanStr(req.body?.clientId, 80);
    if (!clientId || clientId.length < 4) {
      res.status(400).json({error: 'Некорректный идентификатор клиента.'});
      return;
    }
    const tgId = Number.isFinite(Number(req.body?.tgId)) && Number(req.body?.tgId) > 0
      ? Number(req.body.tgId)
      : null;
    const player = findOrCreatePlayerByClient({
      clientId,
      tgId,
      name: req.body?.name,
      handle: req.body?.handle,
      photoUrl: typeof req.body?.photoUrl === 'string' && isSafeHttpUrl(req.body.photoUrl) ? req.body.photoUrl : undefined,
    });
    if (tgId) {
      player.tgId = tgId;
      knownTelegramUsers.add(tgId);
    }
    if (typeof req.body?.name === 'string' && req.body.name.trim()) {
      player.name = cleanStr(req.body.name, 80);
    }
    if (typeof req.body?.handle === 'string' && req.body.handle.trim()) {
      player.handle = cleanHandle(req.body.handle);
    }
    if (typeof req.body?.photoUrl === 'string' && isSafeHttpUrl(req.body.photoUrl)) {
      player.photoUrl = req.body.photoUrl;
    }

    const clientBalance = Math.max(0, Number(req.body?.balance) || 0);
    const pendingDelta = Number(player.pendingBalanceDelta) || 0;
    player.pendingBalanceDelta = 0;
    player.balance = Math.max(0, Math.round((clientBalance + pendingDelta) * 100) / 100);
    player.totalTurnover = Math.max(player.totalTurnover, Number(req.body?.totalTurnover) || 0);
    player.pvpTurnover = Math.max(player.pvpTurnover, Number(req.body?.pvpTurnover) || 0);
    player.winsCount = Math.max(player.winsCount, Math.floor(Number(req.body?.winsCount) || 0));
    player.bestWin = Math.max(player.bestWin, Number(req.body?.bestWin) || 0);
    player.lastActiveAt = Date.now();
    saveRuntimeStore();

    res.json({
      ok: true,
      playerId: player.id,
      balanceDelta: pendingDelta,
      banned: player.banned,
      withdrawFrozen: player.withdrawFrozen,
      role: player.role,
      tgPremiumRefVerified: Boolean(player.tgPremiumRefVerified),
      nftProfileFriendVerified: Boolean(player.nftProfileFriendVerified),
    });
  });

  app.get('/api/leaderboard', (_req, res) => {
    const leaders = [...runtimeStore.players]
      .sort((a, b) => b.totalTurnover - a.totalTurnover || b.bestWin - a.bestWin)
      .slice(0, 50)
      .map((p) => ({
        id: p.id,
        name: p.name,
        handle: p.handle,
        photoUrl: p.photoUrl,
        avatarColor: p.avatarColor,
        totalTurnover: p.totalTurnover,
        pvpTurnover: p.pvpTurnover,
        winsCount: p.winsCount,
        bestWin: p.bestWin,
        role: p.role,
      }));
    res.json({ok: true, players: leaders});
  });

  app.get('/api/admin/players', requireAdmin, (_req, res) => {
    const players = [...runtimeStore.players].sort((a, b) => b.lastActiveAt - a.lastActiveAt);
    res.json({ok: true, players});
  });

  app.patch('/api/admin/players/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const sess = (req as any).adminSession;
    const role = sess?.role as StaffRole;
    const perms: string[] = role === 'owner' ? ['*'] : runtimeStore.rolePermissions[role as 'engineer' | 'admin' | 'moderator' | 'support'] || [];
    const has = (p: string) => role === 'owner' || perms.includes(p);

    const player = runtimeStore.players.find((p) => p.id === id || p.clientId === id);
    if (!player) {
      res.status(404).json({error: 'Игрок не найден в базе.'});
      return;
    }
    if (typeof req.body?.balanceDelta === 'number' && Number.isFinite(req.body.balanceDelta)) {
      if (!has('manage_balance')) {
        res.status(403).json({error: 'Нет права управлять балансом.'});
        return;
      }
      const d = Math.round(req.body.balanceDelta * 100) / 100;
      player.pendingBalanceDelta = Math.round(((player.pendingBalanceDelta || 0) + d) * 100) / 100;
      player.balance = Math.max(0, Math.round((player.balance + d) * 100) / 100);
    }
    if (typeof req.body?.banned === 'boolean') {
      if (!has('ban_players')) {
        res.status(403).json({error: 'Нет права банить игроков.'});
        return;
      }
      player.banned = req.body.banned;
    }
    if (typeof req.body?.withdrawFrozen === 'boolean') {
      if (!has('ban_players') && !has('manage_withdrawals')) {
        res.status(403).json({error: 'Нет права замораживать выводы.'});
        return;
      }
      player.withdrawFrozen = req.body.withdrawFrozen;
    }
    if (typeof req.body?.note === 'string') {
      player.note = req.body.note.trim().slice(0, 300);
    }
    if (req.body?.resetTurnover === true) {
      if (!has('manage_balance')) {
        res.status(403).json({error: 'Нет права сбрасывать оборот.'});
        return;
      }
      player.totalTurnover = 0;
      player.pvpTurnover = 0;
    }
    if (typeof req.body?.tgPremiumRefVerified === 'boolean') {
      player.tgPremiumRefVerified = req.body.tgPremiumRefVerified;
    }
    if (typeof req.body?.nftProfileFriendVerified === 'boolean') {
      player.nftProfileFriendVerified = req.body.nftProfileFriendVerified;
    }
    if (typeof req.body?.role === 'string' && ['engineer', 'admin', 'moderator', 'support', 'player'].includes(req.body.role)) {
      if (role !== 'owner') {
        res.status(403).json({error: 'Назначать должности может только Владелец.'});
        return;
      }
      player.role = req.body.role as StaffRole;
    }
    saveRuntimeStore();
    res.json({ok: true, player});
  });

  app.delete('/api/admin/players/:id', requirePerm('ban_players'), (req, res) => {
    const id = String(req.params.id || '');
    runtimeStore.players = runtimeStore.players.filter((p) => p.id !== id && p.clientId !== id);
    saveRuntimeStore();
    res.json({ok: true});
  });

  /* ---------- Shared Vouchers API (PC & Phone synced) ---------- */
  app.get('/api/admin/vouchers', requirePerm('manage_vouchers'), (_req, res) => {
    res.json({ok: true, vouchers: runtimeStore.vouchers});
  });

  app.post('/api/admin/vouchers', requirePerm('manage_vouchers'), (req, res) => {
    const code = cleanStr(req.body?.code, 32).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (code.length < 3) {
      res.status(400).json({error: 'Код ваучера должен быть не короче 3 символов.'});
      return;
    }
    if (runtimeStore.vouchers.some((v) => v.code.toUpperCase() === code)) {
      res.status(409).json({error: 'Такой ваучер уже существует.'});
      return;
    }
    const rewardStars = Math.max(10, Math.min(1_000_000, Math.round(Number(req.body?.rewardStars) || 100)));
    const maxUses = Math.max(1, Math.min(100_000, Math.round(Number(req.body?.maxUses) || 50)));
    const voucher: ServerVoucher = {
      id: `vc-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      code,
      rewardStars,
      maxUses,
      usedCount: 0,
      redeemedBy: [],
      active: true,
      createdAt: Date.now(),
    };
    runtimeStore.vouchers.unshift(voucher);
    saveRuntimeStore();
    res.json({ok: true, voucher});
  });

  app.patch('/api/admin/vouchers/:id', requirePerm('manage_vouchers'), (req, res) => {
    const id = String(req.params.id || '');
    const v = runtimeStore.vouchers.find((item) => item.id === id);
    if (!v) {
      res.status(404).json({error: 'Ваучер не найден.'});
      return;
    }
    if (typeof req.body?.active === 'boolean') v.active = req.body.active;
    saveRuntimeStore();
    res.json({ok: true, voucher: v});
  });

  app.delete('/api/admin/vouchers/:id', requirePerm('manage_vouchers'), (req, res) => {
    const id = String(req.params.id || '');
    runtimeStore.vouchers = runtimeStore.vouchers.filter((v) => v.id !== id);
    saveRuntimeStore();
    res.json({ok: true});
  });

  app.post('/api/vouchers/redeem', (req, res) => {
    const code = cleanStr(req.body?.code, 32).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const clientId = cleanStr(req.body?.clientId, 80);
    const tgId = Number.isFinite(Number(req.body?.tgId)) && Number(req.body?.tgId) > 0 ? String(req.body.tgId) : '';
    const userKey = tgId ? `tg:${tgId}` : clientId ? `cid:${clientId}` : '';

    if (!code) {
      res.status(400).json({error: 'Введите код ваучера.'});
      return;
    }
    if (!userKey) {
      res.status(400).json({error: 'Не удалось определить аккаунт.'});
      return;
    }
    const found = runtimeStore.vouchers.find((v) => v.code.toUpperCase() === code);
    if (!found || !found.active) {
      res.status(404).json({error: 'Ваучер не найден или деактивирован.'});
      return;
    }
    if (found.redeemedBy.includes(userKey)) {
      res.status(409).json({error: 'Вы уже активировали этот ваучер.'});
      return;
    }
    if (found.usedCount >= found.maxUses) {
      res.status(409).json({error: 'Лимит активаций ваучера исчерпан.'});
      return;
    }

    found.usedCount += 1;
    found.redeemedBy.push(userKey);
    saveRuntimeStore();
    res.json({
      ok: true,
      code: found.code,
      rewardStars: found.rewardStars,
      voucher: {
        id: found.id,
        code: found.code,
        rewardStars: found.rewardStars,
        maxUses: found.maxUses,
        usedCount: found.usedCount,
        usedBySelf: true,
        active: found.active,
        createdAt: found.createdAt,
      },
    });
  });

  /* ---------- Shared Support Tickets API (PC & Phone synced) ---------- */
  app.get('/api/support/tickets', (req, res) => {
    const clientId = cleanStr(req.query.clientId, 80);
    if (!clientId) {
      res.json({ok: true, tickets: []});
      return;
    }
    const tickets = runtimeStore.tickets
      .filter((t) => t.clientId === clientId)
      .sort((a, b) => b.updatedAt - a.updatedAt);
    res.json({ok: true, tickets});
  });

  app.post('/api/support/tickets', (req, res) => {
    const clientId = cleanStr(req.body?.clientId, 80);
    const subject = cleanStr(req.body?.subject, 140);
    const message = cleanStr(req.body?.message, 2000);
    const category = cleanStr(req.body?.category, 32) || 'other';
    const userHandle = cleanHandle(req.body?.userHandle);
    const linkedTxId = cleanStr(req.body?.linkedTxId, 64) || undefined;
    const isVip = Boolean(req.body?.isVip);
    if (!clientId || !subject || !message) {
      res.status(400).json({error: 'Заполните тему и сообщение.'});
      return;
    }
    const now = Date.now();
    const id = `VS-${crypto.randomInt(1100, 9999)}`;
    const ticket: ServerSupportTicket = {
      id,
      clientId,
      subject,
      category,
      status: 'open',
      linkedTxId,
      userHandle,
      isVip,
      createdAt: now,
      updatedAt: now,
      unreadByUser: 0,
      unreadByAgent: 1,
      messages: [
        {
          id: `msg-${now}-u`,
          sender: 'user',
          authorName: userHandle,
          text: message,
          createdAt: now,
        },
        {
          id: `msg-${now}-sys`,
          sender: 'system',
          authorName: 'Система',
          text: isVip
            ? 'VIP-обращение (Алмаз): приоритетно передано старшему оператору поддержки.'
            : 'Обращение передано в админ-панель поддержки. Оператор ответит в ближайшее время.',
          createdAt: now + 50,
        },
      ],
    };
    runtimeStore.tickets.unshift(ticket);
    if (runtimeStore.tickets.length > 300) runtimeStore.tickets.length = 300;
    saveRuntimeStore();
    res.json({ok: true, ticket});
  });

  app.post('/api/support/tickets/:id/messages', (req, res) => {
    const id = String(req.params.id || '');
    const clientId = cleanStr(req.body?.clientId, 80);
    const text = cleanStr(req.body?.text, 2000);
    const ticket = runtimeStore.tickets.find((t) => t.id === id);
    if (!ticket || ticket.clientId !== clientId) {
      res.status(404).json({error: 'Тикет не найден.'});
      return;
    }
    if (!text) {
      res.status(400).json({error: 'Введите сообщение.'});
      return;
    }
    const now = Date.now();
    ticket.messages.push({
      id: `msg-${now}-${crypto.randomBytes(2).toString('hex')}`,
      sender: 'user',
      authorName: ticket.userHandle,
      text,
      createdAt: now,
    });
    ticket.updatedAt = now;
    ticket.unreadByUser = 0;
    ticket.unreadByAgent += 1;
    saveRuntimeStore();
    res.json({ok: true, ticket});
  });

  app.post('/api/support/tickets/:id/read', (req, res) => {
    const id = String(req.params.id || '');
    const clientId = cleanStr(req.body?.clientId, 80);
    const ticket = runtimeStore.tickets.find((t) => t.id === id && t.clientId === clientId);
    if (ticket) {
      ticket.unreadByUser = 0;
      saveRuntimeStore();
    }
    res.json({ok: true});
  });

  app.get('/api/admin/tickets', requirePerm('handle_tickets'), (_req, res) => {
    const tickets = [...runtimeStore.tickets].sort((a, b) => b.updatedAt - a.updatedAt);
    res.json({ok: true, tickets});
  });

  app.post('/api/admin/tickets/:id/messages', requirePerm('handle_tickets'), (req, res) => {
    const id = String(req.params.id || '');
    const text = cleanStr(req.body?.text, 2000);
    const ticket = runtimeStore.tickets.find((t) => t.id === id);
    if (!ticket) {
      res.status(404).json({error: 'Тикет не найден.'});
      return;
    }
    if (!text) {
      res.status(400).json({error: 'Введите текст ответа.'});
      return;
    }
    const sess = (req as any).adminSession;
    const now = Date.now();
    ticket.messages.push({
      id: `msg-${now}-${crypto.randomBytes(2).toString('hex')}`,
      sender: 'agent',
      authorName: `Поддержка (${sess?.name || sess?.handle || 'VS'})`,
      text,
      createdAt: now,
    });
    if (ticket.status === 'open') ticket.status = 'in_progress';
    ticket.updatedAt = now;
    ticket.unreadByAgent = 0;
    ticket.unreadByUser += 1;
    saveRuntimeStore();
    res.json({ok: true, ticket});
  });

  app.patch('/api/admin/tickets/:id', requirePerm('handle_tickets'), (req, res) => {
    const id = String(req.params.id || '');
    const ticket = runtimeStore.tickets.find((t) => t.id === id);
    if (!ticket) {
      res.status(404).json({error: 'Тикет не найден.'});
      return;
    }
    if (req.body?.status && ['open', 'in_progress', 'resolved'].includes(req.body.status)) {
      ticket.status = req.body.status;
      const label = req.body.status === 'open' ? 'Открыт' : req.body.status === 'in_progress' ? 'В работе' : 'Решён';
      ticket.messages.push({
        id: `msg-st-${Date.now()}`,
        sender: 'system',
        authorName: 'Система',
        text: `Статус обращения изменён на «${label}».`,
        createdAt: Date.now(),
      });
      ticket.updatedAt = Date.now();
    }
    if (req.body?.markRead) {
      ticket.unreadByAgent = 0;
    }
    saveRuntimeStore();
    res.json({ok: true, ticket});
  });

  app.post('/api/admin/tickets/:id/bonus', requirePerm('handle_tickets'), (req, res) => {
    const id = String(req.params.id || '');
    const amount = Math.round(Number(req.body?.amount) || 0);
    const ticket = runtimeStore.tickets.find((t) => t.id === id);
    if (!ticket || amount <= 0) {
      res.status(400).json({error: 'Некорректные параметры компенсации.'});
      return;
    }
    const player = runtimeStore.players.find((p) => p.clientId === ticket.clientId);
    if (player) {
      player.pendingBalanceDelta = Math.round(((player.pendingBalanceDelta || 0) + amount) * 100) / 100;
      player.balance = Math.max(0, Math.round((player.balance + amount) * 100) / 100);
    }
    const now = Date.now();
    ticket.status = 'in_progress';
    ticket.updatedAt = now;
    ticket.unreadByUser += 1;
    ticket.messages.push({
      id: `msg-bonus-${now}`,
      sender: 'agent',
      authorName: 'Поддержка VS',
      text: `Вам начислена компенсация от службы поддержки: +${amount} Stars.`,
      bonusAmount: amount,
      createdAt: now,
    });
    saveRuntimeStore();
    res.json({ok: true, ticket});
  });

  /* ---------- Shared Withdrawals API (Stars / TON / NFT gifts) ---------- */
  app.post('/api/withdrawals', (req, res) => {
    const clientId = cleanStr(req.body?.clientId, 80);
    const amount = Math.max(0, Number(req.body?.amount) || 0);
    const method: 'TON' | 'STARS' = req.body?.method === 'TON' ? 'TON' : 'STARS';
    const destination = cleanStr(req.body?.destination, 200);
    if (!clientId || !destination || amount <= 0) {
      res.status(400).json({error: 'Некорректные данные заявки на вывод.'});
      return;
    }
    const reqId = cleanStr(req.body?.id, 32) || `WD-${crypto.randomInt(1000, 9999)}`;
    const wd: ServerWithdrawal = {
      id: reqId,
      clientId,
      playerId: cleanStr(req.body?.playerId, 64) || 'player-self',
      playerName: cleanStr(req.body?.playerName, 80) || 'Игрок',
      playerHandle: cleanHandle(req.body?.playerHandle),
      amount,
      method,
      destination,
      status: 'pending',
      createdAt: Date.now(),
    };
    runtimeStore.withdrawals.unshift(wd);
    saveRuntimeStore();
    res.json({ok: true, withdrawal: wd});
  });

  app.get('/api/admin/withdrawals', requirePerm('manage_withdrawals'), (_req, res) => {
    res.json({ok: true, withdrawals: runtimeStore.withdrawals});
  });

  app.patch('/api/admin/withdrawals/:id', requirePerm('manage_withdrawals'), (req, res) => {
    const id = String(req.params.id || '');
    const status = req.body?.status;
    if (status !== 'approved' && status !== 'rejected') {
      res.status(400).json({error: 'Некорректный статус.'});
      return;
    }
    const wd = runtimeStore.withdrawals.find((w) => w.id === id);
    if (!wd) {
      res.status(404).json({error: 'Заявка не найдена.'});
      return;
    }
    const sess = (req as any).adminSession;
    wd.status = status;
    wd.processedAt = Date.now();
    wd.processedBy = sess?.handle || 'admin';
    if (status === 'rejected') {
      const reason = cleanStr(req.body?.rejectReason, 220);
      if (reason) wd.rejectReason = reason;
      if (!wd.destination.startsWith('NFT:')) {
        const player = runtimeStore.players.find((p) => p.clientId === wd.clientId);
        if (player) {
          player.pendingBalanceDelta = Math.round(((player.pendingBalanceDelta || 0) + wd.amount) * 100) / 100;
        }
      }
    } else {
      delete wd.rejectReason;
    }
    saveRuntimeStore();
    res.json({ok: true, withdrawal: wd});
  });

  /* ---------- Shared Giveaways API with Required Telegram Channels/Chats ---------- */
  function normalizeGiveawayChannel(raw: unknown): ServerGiveawayChannel | null {
    if (!raw || typeof raw !== 'object') return null;
    const obj = raw as {chatId?: unknown; title?: unknown; url?: unknown};
    let chatId = cleanStr(obj.chatId, 80);
    const title = cleanStr(obj.title, 80);
    let url = cleanStr(obj.url, 240);
    if (!chatId && url) {
      const m = /t\.me\/([a-zA-Z0-9_]{3,})/.exec(url);
      if (m) chatId = `@${m[1]}`;
    }
    if (!chatId && !url) return null;
    if (!url && chatId.startsWith('@')) {
      url = `https://t.me/${chatId.slice(1)}`;
    }
    if (url && !isSafeHttpUrl(url)) return null;
    return {
      id: `ch-${crypto.randomBytes(3).toString('hex')}`,
      chatId: chatId || title || 'channel',
      title: title || chatId || 'Канал Telegram',
      url: url || 'https://t.me',
    };
  }

  app.get('/api/giveaways', (_req, res) => {
    const now = Date.now();
    let changed = false;
    for (const gw of runtimeStore.giveaways) {
      if (gw.status === 'active' && gw.endsAt <= now) {
        gw.status = 'finished';
        changed = true;
      }
    }
    if (changed) saveRuntimeStore();
    res.json({
      ok: true,
      giveaways: runtimeStore.giveaways,
      telegramVerifyEnabled: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim()),
    });
  });

  app.post('/api/giveaways', (req, res) => {
    const title = cleanStr(req.body?.title, 120) || 'Быстрый розыгрыш';
    const prizeStars = Math.max(50, Math.round(Number(req.body?.prizeStars) || 50));
    const hours = Math.max(1, Math.min(720, Number(req.body?.durationHours) || 12));
    const clientId = cleanStr(req.body?.clientId, 80);
    const gw: ServerGiveaway = {
      id: `GW-${crypto.randomInt(200, 9999)}`,
      title,
      prizeStars,
      participants: clientId ? 1 : 0,
      participantIds: clientId ? [clientId] : [],
      endsAt: Date.now() + hours * 3600_000,
      status: 'active',
      requiredChannels: [],
      createdBy: cleanHandle(req.body?.createdBy),
      createdAt: Date.now(),
    };
    runtimeStore.giveaways.unshift(gw);
    saveRuntimeStore();
    res.json({ok: true, giveaway: gw});
  });

  app.get('/api/admin/giveaways', requireAdmin, (_req, res) => {
    res.json({
      ok: true,
      giveaways: runtimeStore.giveaways,
      telegramVerifyEnabled: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim()),
    });
  });

  app.post('/api/admin/giveaways', requireAdmin, (req, res) => {
    const sess = (req as any).adminSession;
    const role = sess?.role as StaffRole;
    const perms = role === 'owner' ? ['*'] : runtimeStore.rolePermissions[role as 'engineer' | 'admin' | 'moderator' | 'support'] || [];
    if (role !== 'owner' && !perms.includes('manage_banners') && !perms.includes('manage_vouchers')) {
      res.status(403).json({error: 'Нет права создавать розыгрыши.'});
      return;
    }
    const title = cleanStr(req.body?.title, 120);
    if (!title) {
      res.status(400).json({error: 'Укажите название розыгрыша.'});
      return;
    }
    const prizeStars = Math.max(10, Math.round(Number(req.body?.prizeStars) || 100));
    const hours = Math.max(1, Math.min(720, Number(req.body?.durationHours) || 24));
    const rawChannels = Array.isArray(req.body?.requiredChannels) ? req.body.requiredChannels : [];
    const requiredChannels = rawChannels
      .map(normalizeGiveawayChannel)
      .filter((c: ServerGiveawayChannel | null): c is ServerGiveawayChannel => Boolean(c))
      .slice(0, 12);
    const gw: ServerGiveaway = {
      id: `GW-${crypto.randomInt(200, 9999)}`,
      title,
      prizeStars,
      participants: 0,
      participantIds: [],
      endsAt: Date.now() + hours * 3600_000,
      status: 'active',
      requiredChannels,
      createdBy: sess?.handle || '@owner',
      createdAt: Date.now(),
    };
    runtimeStore.giveaways.unshift(gw);
    saveRuntimeStore();
    res.json({ok: true, giveaway: gw});
  });

  app.patch('/api/admin/giveaways/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    const gw = runtimeStore.giveaways.find((g) => g.id === id);
    if (!gw) {
      res.status(404).json({error: 'Розыгрыш не найден.'});
      return;
    }
    if (req.body?.status === 'finished' || req.body?.status === 'active') {
      gw.status = req.body.status;
    }
    if (Array.isArray(req.body?.requiredChannels)) {
      gw.requiredChannels = req.body.requiredChannels
        .map(normalizeGiveawayChannel)
        .filter((c: ServerGiveawayChannel | null): c is ServerGiveawayChannel => Boolean(c))
        .slice(0, 12);
    }
    saveRuntimeStore();
    res.json({ok: true, giveaway: gw});
  });

  app.delete('/api/admin/giveaways/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id || '');
    runtimeStore.giveaways = runtimeStore.giveaways.filter((g) => g.id !== id);
    saveRuntimeStore();
    res.json({ok: true});
  });

  app.post('/api/giveaways/:id/join', async (req, res) => {
    const id = String(req.params.id || '');
    const clientId = cleanStr(req.body?.clientId, 80);
    const tgId = Number.isFinite(Number(req.body?.tgId)) && Number(req.body?.tgId) > 0 ? Number(req.body.tgId) : null;
    const confirmedChannelIds = Array.isArray(req.body?.confirmedChannelIds)
      ? req.body.confirmedChannelIds.map(String)
      : [];
    const gw = runtimeStore.giveaways.find((g) => g.id === id);
    if (!gw) {
      res.status(404).json({error: 'Розыгрыш не найден.'});
      return;
    }
    if (gw.status !== 'active' || gw.endsAt <= Date.now()) {
      gw.status = 'finished';
      saveRuntimeStore();
      res.status(400).json({error: 'Розыгрыш уже завершён.'});
      return;
    }
    const userKey = tgId ? `tg:${tgId}` : clientId;
    if (!userKey) {
      res.status(400).json({error: 'Не удалось определить участника.'});
      return;
    }
    if (gw.participantIds.includes(userKey)) {
      res.json({ok: true, alreadyJoined: true, giveaway: gw});
      return;
    }

    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const missingChannels: ServerGiveawayChannel[] = [];
    if (gw.requiredChannels.length > 0) {
      if (token && tgId) {
        for (const ch of gw.requiredChannels) {
          if (!ch.chatId || (!ch.chatId.startsWith('@') && !/^-?\d+$/.test(ch.chatId))) {
            continue;
          }
          try {
            const checkResp = await fetch(
              `https://api.telegram.org/bot${token}/getChatMember?chat_id=${encodeURIComponent(ch.chatId)}&user_id=${tgId}`,
              {signal: AbortSignal.timeout(4000)}
            );
            const checkData = (await checkResp.json().catch(() => ({}))) as {
              ok?: boolean;
              result?: {status?: string};
            };
            const st = checkData.result?.status || '';
            const subscribed = ['creator', 'administrator', 'member'].includes(st);
            if (!checkData.ok || !subscribed) {
              missingChannels.push(ch);
            }
          } catch {
            missingChannels.push(ch);
          }
        }
      } else {
        for (const ch of gw.requiredChannels) {
          if (!confirmedChannelIds.includes(ch.id)) {
            missingChannels.push(ch);
          }
        }
      }
    }

    if (missingChannels.length > 0) {
      res.status(403).json({
        ok: false,
        error: 'Подпишитесь на все обязательные каналы и чаты.',
        missingChannels,
      });
      return;
    }

    gw.participantIds.push(userKey);
    gw.participants = gw.participantIds.length;
    saveRuntimeStore();
    res.json({ok: true, giveaway: gw});
  });

  /* ---------- Real-Time Shared PVP Rooms (PC & Phone connected, ZERO bots) ---------- */
  const PVP_ROULETTE_COLORS = ['#19f0a4', '#ec4899', '#facc15', '#06b6d4', '#8b5cf6', '#f97316'];
  const PVP_HOCKEY_COLORS = ['#8b1866', '#9a6b13', '#0e7490', '#5b21b6', '#9f1239', '#155e75'];
  const pvpRooms = new Map<string, PvpRoomState>();

  function getOrCreatePvpRoom(mode: 'roulette' | 'hockey', subMode: 'free' | 'team'): PvpRoomState {
    const key = mode === 'roulette' ? 'roulette' : `hockey-${subMode}`;
    let room = pvpRooms.get(key);
    if (!room) {
      room = {
        key,
        mode,
        subMode,
        phase: 'waiting',
        roundId: 1001 + Math.floor(Math.random() * 500),
        participants: [],
        winnerId: null,
        winnerName: null,
        winnerColor: null,
        winnerBank: 0,
        drawSeed: 0,
        roundHash: crypto.randomBytes(16).toString('hex'),
        spinStartAt: 0,
        winnerUntilAt: 0,
      };
      pvpRooms.set(key, room);
    }
    return room;
  }

  function advancePvpRoom(room: PvpRoomState) {
    const now = Date.now();
    if (room.phase === 'spinning' && now - room.spinStartAt >= 5200) {
      room.phase = 'winner';
      room.winnerUntilAt = now + 4500;
      const bank = room.participants.reduce((s, p) => s + p.amount, 0);
      const winP = room.participants.find((p) => p.id === room.winnerId);
      if (winP && bank > 0) {
        runtimeStore.pvpHistory.unshift({
          id: room.roundId,
          timestamp: new Date().toLocaleString('ru-RU', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}),
          mode: room.mode,
          bank,
          winnerName: winP.name,
          winnerColor: winP.color,
          chance: Math.round((winP.amount / bank) * 1000) / 10,
          hash: room.roundHash,
          participants: room.participants.length,
        });
        if (runtimeStore.pvpHistory.length > 40) runtimeStore.pvpHistory.length = 40;
        saveRuntimeStore();
      }
    } else if (room.phase === 'winner' && now >= room.winnerUntilAt) {
      room.phase = 'waiting';
      room.roundId += 1;
      room.participants = [];
      room.winnerId = null;
      room.winnerName = null;
      room.winnerColor = null;
      room.winnerBank = 0;
      room.drawSeed = 0;
      room.roundHash = crypto.randomBytes(16).toString('hex');
      room.spinStartAt = 0;
      room.winnerUntilAt = 0;
    }
  }

  app.get('/api/pvp/state', (req, res) => {
    const mode: 'roulette' | 'hockey' = req.query.mode === 'hockey' ? 'hockey' : 'roulette';
    const subMode: 'free' | 'team' = req.query.subMode === 'team' ? 'team' : 'free';
    const room = getOrCreatePvpRoom(mode, subMode);
    advancePvpRoom(room);
    const bank = room.participants.reduce((s, p) => s + p.amount, 0);
    res.json({
      ok: true,
      serverNow: Date.now(),
      room: {
        ...room,
        bank,
      },
      history: runtimeStore.pvpHistory.filter((h) => h.mode === mode).slice(0, 15),
    });
  });

  app.post('/api/pvp/bet', (req, res) => {
    const mode: 'roulette' | 'hockey' = req.body?.mode === 'hockey' ? 'hockey' : 'roulette';
    const subMode: 'free' | 'team' = req.body?.subMode === 'team' ? 'team' : 'free';
    const clientId = cleanStr(req.body?.clientId, 80);
    const name = cleanStr(req.body?.name, 40) || 'Игрок';
    const handle = cleanHandle(req.body?.handle);
    const amount = Math.max(1, Math.round(Number(req.body?.amount) || 0));
    const room = getOrCreatePvpRoom(mode, subMode);
    advancePvpRoom(room);

    if (!clientId) {
      res.status(400).json({error: 'Некорректный идентификатор игрока.'});
      return;
    }
    if (room.phase !== 'waiting') {
      res.status(409).json({error: 'Раунд уже идёт — дождитесь следующего.'});
      return;
    }

    const palette = mode === 'hockey' ? PVP_HOCKEY_COLORS : PVP_ROULETTE_COLORS;
    const existing = room.participants.find((p) => p.clientId === clientId);
    if (existing) {
      existing.amount = Math.round((existing.amount + amount) * 100) / 100;
      existing.name = name;
      existing.handle = handle;
    } else {
      const idx = room.participants.length;
      const team: 'red' | 'blue' = idx % 2 === 0 ? 'red' : 'blue';
      const initials = name.slice(0, 2).toUpperCase() || 'VS';
      room.participants.push({
        id: `pvp-${crypto.randomBytes(4).toString('hex')}`,
        clientId,
        name,
        handle,
        initials,
        amount,
        color:
          mode === 'hockey' && subMode === 'team'
            ? team === 'red'
              ? '#9f1239'
              : '#0e7490'
            : palette[idx % palette.length],
        team,
      });
    }
    const bank = room.participants.reduce((s, p) => s + p.amount, 0);
    res.json({ok: true, serverNow: Date.now(), room: {...room, bank}});
  });

  app.post('/api/pvp/start', (req, res) => {
    const mode: 'roulette' | 'hockey' = req.body?.mode === 'hockey' ? 'hockey' : 'roulette';
    const subMode: 'free' | 'team' = req.body?.subMode === 'team' ? 'team' : 'free';
    const room = getOrCreatePvpRoom(mode, subMode);
    advancePvpRoom(room);
    if (room.phase !== 'waiting') {
      const bank = room.participants.reduce((s, p) => s + p.amount, 0);
      res.json({ok: true, serverNow: Date.now(), room: {...room, bank}});
      return;
    }
    if (room.participants.length === 0) {
      res.status(400).json({error: 'Нет участников для запуска раунда.'});
      return;
    }
    const bank = room.participants.reduce((s, p) => s + p.amount, 0);
    const seed = crypto.randomInt(0, 1_000_000) / 1_000_000;
    const ticket = seed * bank;
    let acc = 0;
    let chosen = room.participants[room.participants.length - 1];
    for (const p of room.participants) {
      acc += p.amount;
      if (ticket <= acc) {
        chosen = p;
        break;
      }
    }
    room.phase = 'spinning';
    room.drawSeed = seed;
    room.winnerId = chosen.id;
    room.winnerName = chosen.name;
    room.winnerColor = chosen.color;
    room.winnerBank = bank;
    room.roundHash = crypto
      .createHash('sha256')
      .update(`${room.key}:${room.roundId}:${seed}:${chosen.id}:${Date.now()}`)
      .digest('hex');
    room.spinStartAt = Date.now();
    res.json({ok: true, serverNow: Date.now(), room: {...room, bank}});
  });

  /* ---------- Game RTP Configuration (Admin persistent + Public read) ---------- */
  app.get('/api/config/rtp', (_req, res) => {
    res.json({ok: true, rtpConfig: normalizeRtpConfig(runtimeStore.rtpConfig)});
  });

  app.get('/api/admin/rtp', requirePerm('manage_games'), (_req, res) => {
    res.json({ok: true, rtpConfig: normalizeRtpConfig(runtimeStore.rtpConfig)});
  });

  app.patch('/api/admin/rtp', requirePerm('manage_games'), (req, res) => {
    const incoming = (req.body?.rtpConfig && typeof req.body.rtpConfig === 'object'
      ? req.body.rtpConfig
      : req.body) as Record<string, unknown>;
    const current = normalizeRtpConfig(runtimeStore.rtpConfig);
    const next: ServerRtpConfig = {
      upgrader: incoming?.upgrader !== undefined ? clampRtpValue(incoming.upgrader, current.upgrader) : current.upgrader,
      crash: incoming?.crash !== undefined ? clampRtpValue(incoming.crash, current.crash) : current.crash,
      mineslot: incoming?.mineslot !== undefined ? clampRtpValue(incoming.mineslot, current.mineslot) : current.mineslot,
      pickaxe: incoming?.pickaxe !== undefined ? clampRtpValue(incoming.pickaxe, current.pickaxe) : current.pickaxe,
      chance: incoming?.chance !== undefined ? clampRtpValue(incoming.chance, current.chance) : current.chance,
      ufc: incoming?.ufc !== undefined ? clampRtpValue(incoming.ufc, current.ufc) : current.ufc,
    };
    runtimeStore.rtpConfig = next;
    saveRuntimeStore();
    res.json({ok: true, rtpConfig: next});
  });

  /* ---------- NFT Gift Price Overrides (Admin persistent + Public read) ---------- */
  app.get('/api/config/gifts', (_req, res) => {
    res.json({ok: true, giftPrices: normalizeGiftPrices(runtimeStore.giftPrices)});
  });

  app.get('/api/admin/gifts', requirePerm('manage_games'), (_req, res) => {
    res.json({ok: true, giftPrices: normalizeGiftPrices(runtimeStore.giftPrices)});
  });

  app.patch('/api/admin/gifts', requirePerm('manage_games'), (req, res) => {
    const incoming = req.body?.giftPrices !== undefined ? req.body.giftPrices : req.body;
    const normalized = normalizeGiftPrices(incoming);
    runtimeStore.giftPrices = normalized;
    saveRuntimeStore();
    res.json({ok: true, giftPrices: runtimeStore.giftPrices});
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
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
            res.setHeader('Pragma', 'no-cache');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      res.setHeader('Pragma', 'no-cache');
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
    console.log(`Vortex Stars server listening on http://localhost:${PORT}`);
    void ensureTelegramUpdatesReady(true);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
