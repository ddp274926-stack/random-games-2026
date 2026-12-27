import {AnimatePresence, motion} from 'framer-motion';
import {useEffect, useState} from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  LifeBuoy,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {TON_MERCHANT_WALLET} from '../data/catalog';
import {formatStars} from '../store/useGameStore';
import {StarGlyph, TonGlyph} from './GiftIcon';

interface ModalShellProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function ModalShell({title, onClose, children}: ModalShellProps) {
  return (
    <AnimatePresence>
      <motion.div
        initial={{opacity: 0}}
        animate={{opacity: 1}}
        exit={{opacity: 0}}
        transition={{duration: 0.18}}
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/72 backdrop-blur-sm p-0 sm:p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{opacity: 0, y: 40, scale: 0.96}}
          animate={{opacity: 1, y: 0, scale: 1}}
          exit={{opacity: 0, y: 30, scale: 0.96}}
          transition={{type: 'spring', stiffness: 360, damping: 28}}
          className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-[#111719] border border-white/[0.11] p-5 shadow-2xl max-h-[88vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-10 h-1 bg-white/15 rounded-full mx-auto mb-3 sm:hidden" />
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-white">{title}</h3>
            <motion.button
              type="button"
              whileTap={{scale: 0.9}}
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/[0.07] hover:bg-white/[0.14] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
              aria-label="Закрыть"
            >
              <X className="w-4 h-4" />
            </motion.button>
          </div>
          {children}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export interface AdminUnlockedPayload {
  token: string;
  role: 'owner' | 'engineer' | 'admin' | 'moderator' | 'support';
  handle: string;
  name: string;
  rolePermissions?: Record<'engineer' | 'admin' | 'moderator' | 'support', string[]>;
}

export function AdminLockModal({
  onUnlocked,
  onClose,
}: {
  onUnlocked: (payload: AdminUnlockedPayload) => void;
  onClose: () => void;
}) {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/auth-status')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Сервер недоступен'))))
      .then((data: {needsSetup?: boolean}) => {
        if (!active) return;
        setNeedsSetup(Boolean(data.needsSetup));
      })
      .catch(() => {
        if (!active) return;
        setError('Не удалось проверить статус доступа');
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim() || busy) return;
    setError('');

    if (needsSetup) {
      if (passcode.length < 8) {
        setError('Минимум 8 символов');
        return;
      }
      if (passcode !== confirmPasscode) {
        setError('Оба поля должны содержать один и тот же пароль');
        return;
      }
    }

    setBusy(true);
    try {
      const endpoint = needsSetup ? '/api/admin/setup' : '/api/admin/login';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({password: passcode.trim()}),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        token?: string;
        role?: 'owner' | 'engineer' | 'admin' | 'moderator' | 'support';
        handle?: string;
        name?: string;
        rolePermissions?: Record<'engineer' | 'admin' | 'moderator' | 'support', string[]>;
        error?: string;
      };
      if (resp.status === 429) {
        setError('Слишком много запросов. Подождите 30–60 секунд и попробуйте снова.');
        setBusy(false);
        return;
      }
      if (!resp.ok || !data.token || !data.role) {
        setError(data.error || 'Неверный код доступа');
        setBusy(false);
        return;
      }
      setPasscode('');
      setConfirmPasscode('');
      onUnlocked({
        token: data.token,
        role: data.role,
        handle: data.handle || '@staff',
        name: data.name || '',
        rolePermissions: data.rolePermissions,
      });
    } catch {
      setError('Ошибка соединения с сервером');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell
      title={needsSetup ? 'Первичная настройка доступа' : 'Закрытый раздел'}
      onClose={onClose}
    >
      {loadingStatus ? (
        <div className="py-8 text-center text-sm text-[#8b9a9e]">Проверка статуса...</div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="rounded-2xl bg-[#161e21] border border-white/[0.07] p-3.5 flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </span>
            <p className="text-xs text-[#b5c2c5] leading-relaxed">
              {needsSetup
                ? 'Задайте пароль владельца для входа (логин не требуется). Введите его одинаково в оба поля ниже.'
                : 'Введите пароль владельца или персональный код сотрудника (ENG-XXXXXX, ADM-XXXXXX, MOD-XXXXXX, SUP-XXXXXX).'}
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#8b9a9e] block">
              {needsSetup ? 'Новый пароль (минимум 8 символов)' : 'Код доступа'}
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                autoFocus
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={needsSetup ? 'Придумайте пароль' : 'Введите код доступа'}
                className="w-full h-12 rounded-2xl bg-[#0e1315] border border-white/[0.12] pl-4 pr-11 text-sm text-white focus:outline-none focus:border-amber-400/50"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#8b9a9e] hover:text-white absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                aria-label={showPass ? 'Скрыть пароль' : 'Показать пароль'}
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {needsSetup && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#8b9a9e] block">
                Повторите тот же пароль
              </label>
              <input
                type={showPass ? 'text' : 'password'}
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                placeholder="Повторите пароль для подтверждения"
                className="w-full h-12 rounded-2xl bg-[#0e1315] border border-white/[0.12] px-4 text-sm text-white focus:outline-none focus:border-amber-400/50"
              />
            </div>
          )}

          {error && (
            <p className="text-xs font-semibold text-red-300 bg-red-500/10 border border-red-400/25 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy || !passcode.trim()}
            className="btn-shimmer w-full h-12 rounded-2xl bg-gradient-to-r from-[#f59e0b] to-[#f7c844] text-[#281600] font-extrabold text-sm cursor-pointer disabled:opacity-45"
          >
            {busy ? 'Проверка...' : needsSetup ? 'Сохранить и войти' : 'Разблокировать'}
          </button>
        </form>
      )}
    </ModalShell>
  );
}

export function WalletModal({
  balance,
  userHandle,
  isTelegramApp,
  walletConnected,
  onTelegramStarsInvoice,
  onVerifyTonDeposit,
  onClose,
}: {
  balance: number;
  userHandle: string;
  isTelegramApp: boolean;
  walletConnected: boolean;
  onTelegramStarsInvoice: (
    amount: number
  ) => Promise<{status: 'paid' | 'external' | 'cancelled' | 'failed'; invoiceUrl?: string; error?: string}>;
  onVerifyTonDeposit: (
    amountStars: number,
    memo: string,
    minNanoTon: number
  ) => Promise<{ok: boolean; paid: boolean; txHash?: string; error?: string}>;
  onClose: () => void;
}) {
  const [amountInput, setAmountInput] = useState('500');
  const [invoiceBusy, setInvoiceBusy] = useState(false);
  const [externalInvoiceUrl, setExternalInvoiceUrl] = useState<string | null>(null);
  const [tonInvoiceOpen, setTonInvoiceOpen] = useState(false);
  const [tonVerifying, setTonVerifying] = useState(false);
  const [tonCheckMsg, setTonCheckMsg] = useState<{tone: 'info' | 'err'; text: string} | null>(null);
  const [copiedWallet, setCopiedWallet] = useState(false);
  const [copiedMemo, setCopiedMemo] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [tonNonce] = useState(() => Math.random().toString(36).slice(2, 7));

  const numericAmt = Math.max(0, Math.floor(Number(amountInput) || 0));
  const usdApprox = (numericAmt * 0.015).toFixed(2);
  const tonAmount = numericAmt * 0.0028;
  const tonApprox = tonAmount.toFixed(3);
  const nanoTon = Math.max(1_000_000, Math.round(tonAmount * 1_000_000_000));
  const cleanHandle = userHandle.replace(/^@/, '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 16) || 'user';
  const tonMemoRaw = `vs_${cleanHandle}_${numericAmt}_${tonNonce}`;
  const memo = encodeURIComponent(tonMemoRaw);
  const tonkeeperUrl = `https://app.tonkeeper.com/transfer/${TON_MERCHANT_WALLET}?amount=${nanoTon}&text=${memo}`;
  const tonDeepLink = `ton://transfer/${TON_MERCHANT_WALLET}?amount=${nanoTon}&text=${memo}`;
  const quickAmounts = [100, 500, 1000, 5000];

  const handleCopyMerchant = () => {
    navigator.clipboard?.writeText(TON_MERCHANT_WALLET).catch(() => {});
    setCopiedWallet(true);
    window.setTimeout(() => setCopiedWallet(false), 1800);
  };

  const handleCopyMemo = () => {
    navigator.clipboard?.writeText(tonMemoRaw).catch(() => {});
    setCopiedMemo(true);
    window.setTimeout(() => setCopiedMemo(false), 1800);
  };

  const handlePayTon = () => {
    if (numericAmt <= 0) return;
    setStatusNotice(null);
    setExternalInvoiceUrl(null);
    setTonCheckMsg(null);
    setTonInvoiceOpen(true);
    const tgWin = window as unknown as {
      Telegram?: {WebApp?: {initData?: string; openLink?: (url: string) => void}};
    };
    if (tgWin.Telegram?.WebApp?.initData) {
      tgWin.Telegram.WebApp.openLink?.(tonkeeperUrl);
    }
  };

  const handleVerifyTon = async () => {
    if (numericAmt <= 0 || tonVerifying) return;
    setTonVerifying(true);
    setTonCheckMsg(null);
    const res = await onVerifyTonDeposit(numericAmt, tonMemoRaw, nanoTon);
    setTonVerifying(false);
    if (res.paid) {
      onClose();
      return;
    }
    if (!res.ok) {
      setTonCheckMsg({tone: 'err', text: res.error || 'Ошибка проверки транзакции TON.'});
      return;
    }
    setTonCheckMsg({
      tone: 'info',
      text: `Перевод с комментарием «${tonMemoRaw}» пока не подтверждён в блокчейне. Подождите 10–20 секунд после отправки и нажмите ещё раз.`,
    });
  };

  const handlePayStars = async () => {
    if (numericAmt <= 0 || invoiceBusy) return;
    setStatusNotice(null);
    setExternalInvoiceUrl(null);
    setTonInvoiceOpen(false);
    setInvoiceBusy(true);
    const res = await onTelegramStarsInvoice(numericAmt);
    setInvoiceBusy(false);
    if (res.status === 'paid') {
      onClose();
      return;
    }
    if (res.status === 'external' && res.invoiceUrl) {
      setExternalInvoiceUrl(res.invoiceUrl);
      return;
    }
    if (res.status === 'cancelled') {
      setStatusNotice('Оплата счёта отменена.');
      return;
    }
    setStatusNotice(res.error || 'Не удалось создать счёт Telegram Stars.');
  };

  return (
    <ModalShell title="Пополнение баланса" onClose={onClose}>
      <div className="rounded-2xl bg-[#172023] p-4 flex items-center justify-between mb-4">
        <div>
          <p className="text-xs text-[#8b9a9e]">Текущий баланс</p>
          <p className="text-2xl font-extrabold tabular-nums text-white mt-0.5 flex items-center gap-1.5">
            <StarGlyph className="w-5 h-5 text-[#f5b935]" />
            {formatStars(balance)}
          </p>
        </div>
        <span className="text-[11px] font-bold text-[#19f0a4] bg-[#19f0a4]/12 border border-[#19f0a4]/25 px-2.5 py-1 rounded-full">
          {isTelegramApp ? 'TG Invoice' : 'TON + Stars'}
        </span>
      </div>

      <div className="space-y-3">
        <label className="text-xs font-semibold text-[#8b9a9e] block">
          Введите сумму пополнения (Stars)
        </label>
        <div className="h-14 rounded-2xl bg-[#0e1315] border border-white/[0.12] focus-within:border-[#19f0a4]/50 px-4 flex items-center gap-2.5">
          <StarGlyph className="w-5 h-5 text-[#f5b935] shrink-0" />
          <input
            type="number"
            min={1}
            inputMode="numeric"
            value={amountInput}
            onChange={(e) => {
              setAmountInput(e.target.value);
              setTonInvoiceOpen(false);
              setTonCheckMsg(null);
              setExternalInvoiceUrl(null);
            }}
            placeholder="Например: 750"
            className="w-full bg-transparent text-2xl font-extrabold text-white tabular-nums focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between text-xs text-[#8b9a9e] px-1 tabular-nums">
          <span>≈ ${usdApprox} USD</span>
          <span>≈ {tonApprox} TON</span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {quickAmounts.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setAmountInput(String(q));
                setTonInvoiceOpen(false);
                setTonCheckMsg(null);
                setExternalInvoiceUrl(null);
              }}
              className={`h-9 rounded-xl text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                numericAmt === q
                  ? 'bg-[#19f0a4]/20 text-[#19f0a4] border border-[#19f0a4]/35'
                  : 'bg-[#172023] hover:bg-[#212c30] text-white border border-transparent'
              }`}
            >
              +{formatStars(q)}
            </button>
          ))}
        </div>

        <p className="text-xs font-semibold text-[#8b9a9e] pt-1">Выберите способ пополнения:</p>
        <div className="grid grid-cols-2 gap-2.5">
          <motion.button
            type="button"
            whileTap={{scale: 0.96}}
            disabled={numericAmt <= 0 || invoiceBusy}
            onClick={handlePayTon}
            className="btn-shimmer h-13 rounded-2xl bg-gradient-to-r from-[#0ea5e9] to-[#29a3f2] text-white font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
          >
            <TonGlyph className="w-4 h-4" />
            <span>TON</span>
          </motion.button>
          <motion.button
            type="button"
            whileTap={{scale: 0.96}}
            disabled={numericAmt <= 0 || invoiceBusy}
            onClick={handlePayStars}
            className="btn-shimmer h-13 rounded-2xl bg-gradient-to-r from-[#f59e0b] to-[#f7c844] text-[#281600] font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
          >
            <StarGlyph className="w-4 h-4" />
            <span>{invoiceBusy ? 'Счёт...' : 'STARS Invoice'}</span>
          </motion.button>
        </div>

        {externalInvoiceUrl && (
          <div className="rounded-2xl bg-amber-500/10 border border-amber-400/35 p-3.5 space-y-2.5">
            <p className="text-xs font-bold text-amber-200">
              Счёт на {formatStars(numericAmt)} ★ открывается в Telegram. Если окно не открылось автоматически, нажмите ниже:
            </p>
            <a
              href={externalInvoiceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-shimmer w-full h-10 rounded-xl bg-gradient-to-r from-[#f59e0b] to-[#f7c844] text-[#281600] text-xs font-extrabold flex items-center justify-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Открыть счёт в Telegram</span>
            </a>
          </div>
        )}

        {tonInvoiceOpen && numericAmt > 0 && (
          <div className="rounded-2xl bg-[#0c1d28] border border-sky-400/35 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-sky-200">
                Инвойс TON · {tonApprox} TON
              </p>
              <span className="text-[10px] font-semibold text-sky-300/80">
                {walletConnected ? 'Кошелёк подключён' : 'Любой TON-кошелёк'}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="rounded-xl bg-black/35 border border-white/[0.08] p-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono-num text-[#cbd5e1] truncate">
                  {TON_MERCHANT_WALLET}
                </span>
                <button
                  type="button"
                  onClick={handleCopyMerchant}
                  className="h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  {copiedWallet ? <Check className="w-3 h-3 text-[#19f0a4]" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedWallet ? 'OK' : 'Кошелёк'}</span>
                </button>
              </div>

              <div className="rounded-xl bg-black/35 border border-white/[0.08] p-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono-num text-amber-200 truncate">
                  Комментарий (memo): {tonMemoRaw}
                </span>
                <button
                  type="button"
                  onClick={handleCopyMemo}
                  className="h-7 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-white inline-flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  {copiedMemo ? <Check className="w-3 h-3 text-[#19f0a4]" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedMemo ? 'OK' : 'Memo'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={tonkeeperUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 rounded-xl bg-[#29a3f2] hover:bg-[#3cb1fa] text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Открыть Tonkeeper</span>
              </a>
              <a
                href={tonDeepLink}
                className="h-10 rounded-xl bg-white/10 hover:bg-white/18 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <TonGlyph className="w-3.5 h-3.5" />
                <span>ton:// инвойс</span>
              </a>
            </div>

            <button
              type="button"
              disabled={tonVerifying}
              onClick={() => void handleVerifyTon()}
              className="w-full h-10 rounded-xl emerald-cta text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${tonVerifying ? 'animate-spin' : ''}`} />
              <span>{tonVerifying ? 'Проверяем сеть TON...' : 'Проверить оплату TON'}</span>
            </button>

            {tonCheckMsg && (
              <p
                className={`text-[11px] leading-relaxed rounded-xl px-3 py-2 border ${
                  tonCheckMsg.tone === 'err'
                    ? 'bg-red-500/12 border-red-400/30 text-red-200'
                    : 'bg-sky-500/10 border-sky-400/25 text-sky-200'
                }`}
              >
                {tonCheckMsg.text}
              </p>
            )}
          </div>
        )}

        {statusNotice && (
          <div className="rounded-2xl bg-amber-500/10 border border-amber-400/30 p-3">
            <p className="text-xs text-amber-200 leading-relaxed">{statusNotice}</p>
          </div>
        )}
      </div>

      <p className="text-[11px] text-[#6f7e82] mt-4 leading-relaxed">
        Кнопка <strong className="text-sky-300/90">TON</strong> открывает перевод в кошельке и проверяет транзакцию в блокчейне TON. <strong className="text-amber-300/90">STARS Invoice</strong> создаёт официальный счёт Telegram Stars.
      </p>
      <p className="text-[11px] text-[#8b9a9e]/80 mt-2 pt-2 border-t border-white/[0.06] leading-relaxed">
        Также можно пополнить баланс через администратора в разделе «Поддержка».
      </p>
    </ModalShell>
  );
}

export function ConnectWalletModal({
  connected,
  address,
  onConnect,
  onDisconnect,
  onClose,
}: {
  connected: boolean;
  address: string;
  onConnect: (addr: string) => void;
  onDisconnect: () => void;
  onClose: () => void;
}) {
  const [customAddress, setCustomAddress] = useState(address || '');
  const [error, setError] = useState('');
  const wallets = ['Tonkeeper', 'MyTonWallet', 'Telegram Wallet'];

  const handleManualConnect = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customAddress.trim();
    if (!/^(UQ|EQ|kQ|0Q)[A-Za-z0-9_-]{30,60}$/.test(cleaned)) {
      setError('Введите корректный TON-адрес (начинается с UQ или EQ)');
      return;
    }
    setError('');
    onConnect(cleaned);
    onClose();
  };

  return (
    <ModalShell title="Подключение TON кошелька" onClose={onClose}>
      {connected ? (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#19f0a4]/10 border border-[#19f0a4]/25 p-4">
            <p className="text-xs text-[#19f0a4] font-semibold">Кошелёк подключён</p>
            <p className="text-sm font-mono-num text-white mt-1 break-all">{address}</p>
          </div>
          <motion.button
            type="button"
            whileTap={{scale: 0.97}}
            onClick={() => {
              onDisconnect();
              onClose();
            }}
            className="w-full h-11 rounded-2xl bg-red-500/15 hover:bg-red-500/25 text-red-300 text-sm font-bold transition-colors cursor-pointer"
          >
            Отключить кошелёк
          </motion.button>
        </div>
      ) : (
        <div className="space-y-3.5">
          <form onSubmit={handleManualConnect} className="space-y-2.5">
            <label className="text-xs font-semibold text-[#8b9a9e] block">
              Вставьте ваш адрес TON-кошелька
            </label>
            <input
              type="text"
              value={customAddress}
              onChange={(e) => {
                setCustomAddress(e.target.value);
                setError('');
              }}
              placeholder="UQ... или EQ..."
              className="w-full h-11 rounded-2xl bg-[#0e1315] border border-white/[0.12] px-3.5 text-xs font-mono-num text-white focus:outline-none focus:border-[#29a3f2]/60"
            />
            {error && <p className="text-[11px] text-red-300">{error}</p>}
            <button
              type="submit"
              className="w-full h-11 rounded-2xl bg-[#29a3f2] hover:bg-[#3cb1fa] text-white text-sm font-extrabold cursor-pointer"
            >
              Подключить адрес
            </button>
          </form>

          <div className="rounded-2xl bg-[#161e21] border border-white/[0.06] p-3 space-y-2">
            <p className="text-[11px] font-semibold text-[#8b9a9e]">Поддерживаемые кошельки</p>
            <div className="flex flex-wrap gap-2">
              {wallets.map((w) => (
                <span
                  key={w}
                  className="h-8 px-3 rounded-xl bg-[#0e1315] border border-white/[0.08] inline-flex items-center gap-1.5 text-xs font-semibold text-slate-200"
                >
                  <TonGlyph className="w-3 h-3 text-[#29a3f2]" />
                  {w}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </ModalShell>
  );
}

export function SettingsModal({
  soundEnabled,
  garlandEnabled,
  adminUnlocked,
  onToggleSound,
  onToggleGarland,
  onOpenSupport,
  onOpenAdmin,
  onClose,
}: {
  soundEnabled: boolean;
  garlandEnabled: boolean;
  adminUnlocked: boolean;
  onToggleSound: () => void;
  onToggleGarland: () => void;
  onOpenSupport: () => void;
  onOpenAdmin: () => void;
  onClose: () => void;
}) {
  return (
    <ModalShell title="Настройки" onClose={onClose}>
      <div className="space-y-3">
        <button
          type="button"
          onClick={onToggleSound}
          className="w-full h-14 px-4 rounded-2xl bg-[#172023] hover:bg-[#1f292e] flex items-center justify-between cursor-pointer"
        >
          <span className="flex items-center gap-3 text-sm font-semibold text-white">
            {soundEnabled ? <Volume2 className="w-4 h-4 text-[#19f0a4]" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            Звуковые эффекты
          </span>
          <span
            className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
              soundEnabled ? 'bg-[#19f0a4] justify-end' : 'bg-white/15 justify-start'
            }`}
          >
            <motion.span layout transition={{type: 'spring', stiffness: 500, damping: 32}} className="w-5 h-5 rounded-full bg-white shadow" />
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleGarland}
          className="w-full h-14 px-4 rounded-2xl bg-[#172023] hover:bg-[#1f292e] flex items-center justify-between cursor-pointer"
        >
          <span className="flex items-center gap-3 text-sm font-semibold text-white">
            <Sparkles className="w-4 h-4 text-amber-300" />
            Праздничная гирлянда
          </span>
          <span
            className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
              garlandEnabled ? 'bg-[#19f0a4] justify-end' : 'bg-white/15 justify-start'
            }`}
          >
            <motion.span layout transition={{type: 'spring', stiffness: 500, damping: 32}} className="w-5 h-5 rounded-full bg-white shadow" />
          </span>
        </button>

        {adminUnlocked && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAdmin();
            }}
            className="w-full h-14 px-4 rounded-2xl bg-amber-500/12 hover:bg-amber-500/20 border border-amber-400/25 flex items-center justify-between text-sm font-bold text-amber-300 cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <ShieldCheck className="w-4 h-4" />
              Открыть админ-панель
            </span>
            <span>→</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenSupport();
          }}
          className="w-full h-14 px-4 rounded-2xl bg-[#19f0a4]/12 hover:bg-[#19f0a4]/20 border border-[#19f0a4]/25 flex items-center justify-between text-sm font-bold text-[#19f0a4] cursor-pointer"
        >
          <span className="flex items-center gap-3">
            <LifeBuoy className="w-4 h-4" />
            Служба поддержки 24/7
          </span>
          <span>→</span>
        </button>
      </div>
    </ModalShell>
  );
}
