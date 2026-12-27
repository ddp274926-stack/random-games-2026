import {AnimatePresence, motion} from 'framer-motion';
import {useEffect, useState} from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Crown,
  Gift,
  Info,
  Lock,
  ScrollText,
  Tag,
  Ticket,
  TrendingUp,
  Trophy,
  Unlock,
  Users,
} from 'lucide-react';
import profileHeroRibbonImg from '../assets/images/profile_hero_ribbon_1798387476259.jpg';
import {getNextRank, getRankForXp, RANK_LADDER, RARITY_STYLES, ROLE_META} from '../data/catalog';
import {formatStars} from '../store/useGameStore';
import type {
  Giveaway,
  NftRefVerification,
  OwnedGift,
  PaymentMethod,
  StaffRole,
  Transaction,
  WithdrawalRequest,
  WithdrawalStatus,
} from '../types/app';
import {GiftIcon, StarGlyph, TonGlyph} from './GiftIcon';
import {ModalShell} from './Modals';

interface ProfileViewProps {
  userName: string;
  userHandle: string;
  isTelegramApp: boolean;
  tgUserId: number | null;
  tgPhotoUrl: string;
  activeRole: StaffRole;
  balance: number;
  xp: number;
  totalTurnover: number;
  rakeback: number;
  bestWin: number;
  winsCount: number;
  daysWithUs: number;
  totalReferrals: number;
  totalRefEarned: number;
  totalActions: number;
  depositsCount: number;
  spentCount: number;
  withdrawalsCount: number;
  inventory: OwnedGift[];
  transactions: Transaction[];
  withdrawals: WithdrawalRequest[];
  giveaways: Giveaway[];
  nftRefCheck: NftRefVerification;
  onClaimRakeback: () => void;
  onRedeemVoucher: (code: string) => Promise<boolean> | boolean;
  onSellGift: (instanceId: string) => void;
  onToggleLock: (instanceId: string) => void;
  onOpenReferrals: () => void;
  onOpenCases: () => void;
  onRequestWithdraw: (amount: number, target: string, method: PaymentMethod) => boolean;
  onRequestNftWithdraw: (instanceId: string) => {ok: boolean; reason?: 'requires_ref' | 'frozen' | 'not_found'};
  onCreateGiveaway: (title: string, prizeStars: number) => boolean;
  onOpenSupportWithTx: (txId: string) => void;
  showToast: (text: string, tone?: 'emerald' | 'gold' | 'red') => void;
}

const WD_STATUS_META: Record<WithdrawalStatus, {label: string; cls: string}> = {
  pending: {label: 'В ожидании', cls: 'bg-amber-500/15 text-amber-300 border-amber-400/30'},
  approved: {label: 'Одобрен', cls: 'bg-[#19f0a4]/15 text-[#19f0a4] border-[#19f0a4]/30'},
  rejected: {label: 'Отклонён', cls: 'bg-red-500/15 text-red-300 border-red-400/30'},
};

function formatRakebackCountdown(nowMs: number): string {
  const now = new Date(nowMs);
  const day = now.getDay(); // 0=Sun..6=Sat
  const daysToSat = (6 - day + 7) % 7 || 7;
  const target = new Date(now);
  target.setDate(now.getDate() + daysToSat);
  target.setHours(0, 0, 0, 0);
  const diff = Math.max(0, Math.floor((target.getTime() - nowMs) / 1000));
  const d = Math.floor(diff / 86400);
  const h = Math.floor((diff % 86400) / 3600);
  const m = Math.floor((diff % 3600) / 60);
  const s = diff % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d}д ${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function ProfileView({
  userName,
  userHandle,
  isTelegramApp,
  tgUserId,
  tgPhotoUrl,
  activeRole,
  balance,
  xp,
  totalTurnover: _totalTurnover,
  rakeback,
  bestWin,
  winsCount,
  daysWithUs,
  totalReferrals,
  totalRefEarned,
  totalActions,
  depositsCount,
  spentCount,
  withdrawalsCount,
  inventory,
  transactions,
  withdrawals,
  giveaways,
  nftRefCheck,
  onClaimRakeback,
  onRedeemVoucher,
  onSellGift,
  onToggleLock,
  onOpenReferrals,
  onOpenCases,
  onRequestWithdraw,
  onRequestNftWithdraw,
  onCreateGiveaway,
  onOpenSupportWithTx,
  showToast,
}: ProfileViewProps) {
  const [statTab, setStatTab] = useState<'balance' | 'withdrawals' | 'giveaways'>('balance');
  const [expandedTx, setExpandedTx] = useState<string | null>(null);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [showGiveaway, setShowGiveaway] = useState(false);
  const [showRanks, setShowRanks] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [showRakebackInfo, setShowRakebackInfo] = useState(false);
  const [lockedNftGift, setLockedNftGift] = useState<OwnedGift | null>(null);
  const [voucherInput, setVoucherInput] = useState('');
  const [withdrawAmt, setWithdrawAmt] = useState('100');
  const [withdrawAddr, setWithdrawAddr] = useState(userHandle);
  const [withdrawMethod, setWithdrawMethod] = useState<PaymentMethod>('STARS');
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [gwTitle, setGwTitle] = useState('');
  const [gwPrize, setGwPrize] = useState('50');
  const [txPage, setTxPage] = useState(1);
  const [wdPage, setWdPage] = useState(1);
  const [gwPage, setGwPage] = useState(1);
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const HISTORY_PAGE_SIZE = 5;
  const txTotalPages = Math.max(1, Math.ceil(transactions.length / HISTORY_PAGE_SIZE));
  const safeTxPage = Math.min(txPage, txTotalPages);
  const visibleTransactions = transactions.slice(
    (safeTxPage - 1) * HISTORY_PAGE_SIZE,
    safeTxPage * HISTORY_PAGE_SIZE
  );
  const wdTotalPages = Math.max(1, Math.ceil(withdrawals.length / HISTORY_PAGE_SIZE));
  const safeWdPage = Math.min(wdPage, wdTotalPages);
  const visibleWithdrawals = withdrawals.slice(
    (safeWdPage - 1) * HISTORY_PAGE_SIZE,
    safeWdPage * HISTORY_PAGE_SIZE
  );
  const gwTotalPages = Math.max(1, Math.ceil(giveaways.length / HISTORY_PAGE_SIZE));
  const safeGwPage = Math.min(gwPage, gwTotalPages);
  const visibleGiveaways = giveaways.slice(
    (safeGwPage - 1) * HISTORY_PAGE_SIZE,
    safeGwPage * HISTORY_PAGE_SIZE
  );

  const roleInfo = ROLE_META[activeRole];
  const rank = getRankForXp(xp);
  const nextRank = getNextRank(xp);
  const xpProgress = nextRank
    ? Math.min(100, Math.max(4, Math.round(((xp - rank.minXp) / (nextRank.minXp - rank.minXp)) * 100)))
    : 100;
  const pendingWithdrawals = withdrawals.filter((w) => w.status === 'pending').length;
  const isSaturday = new Date(nowMs).getDay() === 6;

  const inviteLink = `https://t.me/VortexStarsBot?start=nftref_${tgUserId || 'owner'}`;

  const copyInviteLink = () => {
    navigator.clipboard?.writeText(inviteLink).catch(() => {});
    showToast('Ссылка-приглашение скопирована', 'emerald');
  };

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      {/* Identity + Compact 2x2 Stats matching Screenshot 1 top */}
      <div className="flex flex-col items-center text-center pt-1 pb-1">
        <div className="relative">
          {tgPhotoUrl && !avatarFailed ? (
            <img
              src={tgPhotoUrl}
              alt={userName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className={`w-20 h-20 rounded-full object-cover border-2 shadow-xl ${rank.frameCls}`}
            />
          ) : (
            <div
              className={`w-20 h-20 rounded-full bg-gradient-to-br from-[#19f0a4]/40 via-slate-800 to-emerald-950 border-2 flex items-center justify-center text-xl font-display font-extrabold text-white shadow-xl ${rank.frameCls}`}
            >
              {userName.slice(0, 2).toUpperCase() || 'VS'}
            </div>
          )}
          <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#1b2226] border border-white/15 flex items-center justify-center text-slate-200">
            <TonGlyph className="w-3.5 h-3.5" />
          </span>
        </div>

        <p className="text-sm font-bold text-[#9aa9ad] mt-2.5 flex flex-wrap items-center justify-center gap-2">
          <span>{userHandle}</span>
          <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold inline-flex items-center gap-1 ${rank.badgeCls}`}>
            <Crown className="w-3 h-3" />
            {rank.label}
          </span>
          <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${roleInfo.badgeCls}`}>
            {roleInfo.label}
          </span>
        </p>
        {isTelegramApp && tgUserId ? (
          <p className="text-[11px] text-[#19f0a4]/85 mt-0.5 font-mono-num">
            Telegram Mini App · ID {tgUserId}
          </p>
        ) : null}

        {/* 2x2 Compact Metrics Strip matching Screenshot 1 */}
        <div className="grid grid-cols-2 gap-x-8 gap-y-3.5 mt-4 w-full max-w-sm">
          <div className="flex flex-col items-center">
            <p className="text-xl font-extrabold text-white tabular-nums flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#8b9a9e]" />
              <span>{totalReferrals}</span>
            </p>
            <p className="text-xs text-[#8b9a9e] mt-0.5">Рефералов</p>
          </div>
          <div className="flex flex-col items-center">
            <p className="text-xl font-extrabold text-white tabular-nums flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-[#8b9a9e]" />
              <span>{winsCount}</span>
            </p>
            <p className="text-xs text-[#8b9a9e] mt-0.5">Побед</p>
          </div>
          <div className="flex flex-col items-center">
            <p className="text-xl font-extrabold text-white tabular-nums flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#8b9a9e]" />
              <span>{daysWithUs}</span>
            </p>
            <p className="text-xs text-[#8b9a9e] mt-0.5">Дней с нами</p>
          </div>
          <div className="flex flex-col items-center">
            <p className="text-xl font-extrabold text-white tabular-nums flex items-center gap-1.5">
              <StarGlyph className="w-4 h-4 text-[#f5b935]" />
              <span>{formatStars(bestWin)}</span>
            </p>
            <p className="text-xs text-[#8b9a9e] mt-0.5">Лучший выигрыш</p>
          </div>
        </div>
      </div>

      {/* Hero Balance + Gold Bow Artwork + Stacked CTAs matching Screenshot 2 top */}
      <section className="relative rounded-[26px] bg-[#0e1316] border border-white/[0.08] overflow-hidden p-4 space-y-3">
        <img
          src={profileHeroRibbonImg}
          alt=""
          referrerPolicy="no-referrer"
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0e1316]/95 via-[#0e1316]/72 to-transparent"
        />

        <div className="relative z-10 flex items-baseline gap-2.5 pt-1">
          <span className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums tracking-tight">
            {formatStars(balance)} Stars
          </span>
          <span className="text-xs sm:text-sm text-[#9aa9ad] font-semibold tabular-nums">
            ≈ ${(balance * 0.015).toFixed(2)}
          </span>
        </div>

        <div className="relative z-10 space-y-2">
          <motion.button
            type="button"
            whileTap={{scale: 0.98}}
            onClick={() => setShowGiveaway(true)}
            className="btn-shimmer w-full h-11 rounded-2xl bg-gradient-to-r from-[#f6c445] to-[#ed9d24] text-[#261600] font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_8px_22px_-8px_rgba(246,196,69,0.5)]"
          >
            <span>Создать розыгрыш</span>
            <StarGlyph className="w-3.5 h-3.5" />
            <span>50</span>
          </motion.button>
          <motion.button
            type="button"
            whileTap={{scale: 0.98}}
            onClick={() => setShowWithdraw(true)}
            className="w-full h-11 rounded-2xl bg-[#1a2225]/92 hover:bg-[#232d31] border border-white/[0.08] text-white font-bold text-sm cursor-pointer"
          >
            Вывести
          </motion.button>
        </div>
      </section>

      {/* Мои подарки Card matching Screenshot 1 */}
      <section className="rounded-[24px] bg-[#101618] border border-white/[0.07] p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <Gift className="w-4 h-4 text-[#8b9a9e]" />
            <span>Мои подарки</span>
          </h2>
          <span className="text-xs text-[#8b9a9e] tabular-nums">{inventory.length} шт.</span>
        </div>

        {inventory.length === 0 ? (
          <p className="text-xs text-[#8b9a9e] py-3 text-center">
            Инвентарь пуст — откройте кейс или сыграйте в Апгрейдер.
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {inventory.map((g) => {
              const st = RARITY_STYLES[g.rarity];
              return (
                <motion.div
                  key={g.instanceId}
                  whileHover={{y: -2}}
                  className={`rounded-2xl bg-gradient-to-b ${st.cardBg} border ${st.border} p-2.5 flex flex-col items-center text-center gap-2 relative`}
                >
                  <div className="w-full flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded-full bg-[#19f0a4] text-[#041911] text-[10px] font-extrabold leading-none">
                      {g.isNft || g.price >= 250 ? 'NFT' : 'Подарок'}
                    </span>
                  </div>

                  <div className="relative flex items-center justify-center py-1">
                    <GiftIcon name={g.icon} className="w-16 h-16 drop-shadow-md" />
                    <button
                      type="button"
                      onClick={() => onToggleLock(g.instanceId)}
                      className="w-7 h-7 rounded-full bg-[#101618]/90 border border-white/15 flex items-center justify-center text-amber-300 hover:text-white absolute -bottom-1 -right-2 cursor-pointer"
                      aria-label={g.locked ? 'Разблокировать' : 'Заблокировать'}
                    >
                      {g.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5 text-slate-300" />}
                    </button>
                  </div>

                  <p className="text-xs font-bold text-white truncate max-w-full">{g.name}</p>

                  <div className="w-full space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const res = onRequestNftWithdraw(g.instanceId);
                        if (!res.ok && res.reason === 'requires_ref') {
                          setLockedNftGift(g);
                        }
                      }}
                      className="w-full h-8 rounded-xl bg-[#19f0a4]/16 hover:bg-[#19f0a4]/26 border border-[#19f0a4]/35 text-[11px] font-extrabold text-[#19f0a4] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <ArrowUpRight className="w-3 h-3" />
                      <span>Вывести NFT</span>
                    </button>
                    <button
                      type="button"
                      disabled={g.locked}
                      onClick={() => onSellGift(g.instanceId)}
                      className="w-full h-8 rounded-xl bg-black/40 hover:bg-black/60 text-[11px] font-bold text-[#f5b935] tabular-nums flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <span>Продать</span>
                      <span>{formatStars(g.price)} ★</span>
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Stacked Full-Width Gift Buttons matching Screenshot 1 */}
        <div className="space-y-2 pt-0.5">
          <button
            type="button"
            onClick={onOpenCases}
            className="btn-shimmer w-full h-12 rounded-2xl emerald-cta text-sm font-extrabold cursor-pointer"
          >
            Пополнить подарки
          </button>
          <button
            type="button"
            onClick={onOpenCases}
            className="w-full h-12 rounded-2xl bg-[#1c2326] hover:bg-[#252f33] text-sm font-bold text-white cursor-pointer"
          >
            Оценить подарок
          </button>
        </div>
      </section>

      {/* Рейкбек Card matching Screenshot 1 */}
      <section className="relative rounded-[24px] overflow-hidden bg-gradient-to-bl from-[#0f3829] via-[#101819] to-[#101618] border border-white/[0.08] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <Tag className="w-4 h-4 text-[#8b9a9e]" />
            <span>Рейкбек</span>
          </h2>
          <button
            type="button"
            onClick={() => setShowRakebackInfo((v) => !v)}
            className="w-8 h-8 rounded-full bg-white/[0.1] hover:bg-white/[0.18] flex items-center justify-center text-[#cbd5e1] cursor-pointer"
            aria-label="Условия рейкбека"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1">
          <p className="text-sm font-bold text-white">
            Возврат {rank.rakebackPct}% от проигрыша в играх
          </p>
          <p className="text-xs text-[#8b9a9e] leading-relaxed">
            Возврат осуществляется на основной баланс каждую субботу (кроме PvP и розыгрышей)
          </p>
        </div>

        {showRakebackInfo && (
          <div className="rounded-xl bg-black/30 border border-[#19f0a4]/20 p-2.5 text-[11px] text-[#cbd5e1]">
            Текущий процент ({rank.rakebackPct}%) зависит от вашего ранга «{rank.label}». Повышайте оборот, чтобы открыть больший возврат вплоть до 15% на Алмазе 3.
          </div>
        )}

        <div className="rounded-2xl bg-[#161e21]/90 border border-white/[0.06] p-3.5">
          <p className="text-xl font-extrabold text-white tabular-nums flex items-center gap-1">
            <span>{formatStars(rakeback)}</span>
            <StarGlyph className="w-4 h-4 text-white" />
          </p>
          <p className="text-xs text-[#8b9a9e] mt-0.5">Сумма вашего рейкбека</p>
        </div>

        <motion.button
          type="button"
          whileTap={{scale: 0.98}}
          disabled={!isSaturday || rakeback < 0.1}
          onClick={onClaimRakeback}
          className={`w-full h-11 rounded-2xl text-sm font-bold transition-colors cursor-pointer disabled:cursor-default ${
            isSaturday && rakeback >= 0.1
              ? 'btn-shimmer emerald-cta font-extrabold'
              : 'bg-[#1a2225] text-[#cbd5e1] opacity-85'
          }`}
        >
          {isSaturday
            ? rakeback >= 0.1
              ? 'Забрать рейкбек'
              : 'Сегодня суббота — пока 0 ★'
            : `Доступно через ${formatRakebackCountdown(nowMs)}`}
        </motion.button>
      </section>

      {/* Реферальная программа Card with 3D % graphic matching Screenshot 2 */}
      <section className="relative rounded-[24px] overflow-hidden bg-gradient-to-br from-[#0e1915] via-[#0e221b] to-[#0a402c] border border-[#19f0a4]/18 p-4 space-y-3">
        {/* Stylized Glowing 3D % Emblem in bottom-right */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute -right-2 -bottom-4 font-display font-black text-[108px] leading-none text-[#19f0a4]/25 drop-shadow-[0_0_24px_rgba(25,240,164,0.45)] rotate-[-12deg]"
        >
          %
        </div>

        <div className="relative z-10">
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-[#8b9a9e]" />
            <span>Реферальная программа</span>
          </h2>
          <p className="text-xs text-[#9aa9ad] mt-1">15% от заработка приложения</p>
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-black/35 border border-white/[0.05] p-3.5">
            <p className="text-xl font-extrabold text-white tabular-nums">{totalReferrals}</p>
            <p className="text-xs text-[#8b9a9e] mt-0.5">Рефералов</p>
          </div>
          <div className="rounded-2xl bg-black/35 border border-white/[0.05] p-3.5">
            <p className="text-xl font-extrabold text-white tabular-nums flex items-center gap-1">
              <span>{formatStars(totalRefEarned)}</span>
              <StarGlyph className="w-4 h-4 text-slate-300" />
            </p>
            <p className="text-xs text-[#8b9a9e] mt-0.5">Stars заработано</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenReferrals}
          className="relative z-10 h-10 px-4 rounded-full bg-[#0f3829] hover:bg-[#144a36] border border-[#19f0a4]/28 text-sm font-bold text-[#19f0a4] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span>Перейти в раздел</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </section>

      {/* Rank Progress & Voucher Activation kept compact & accessible */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <section className="rounded-[24px] bg-[#101618] border border-white/[0.07] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${rank.badgeCls}`}>
                <Crown className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-white truncate">{rank.label}</h2>
                <p className="text-[11px] text-[#8b9a9e] font-mono-num truncate">
                  {nextRank ? `${formatStars(xp)} / ${formatStars(nextRank.minXp)} XP` : `${formatStars(xp)} XP · MAX`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowRanks(true)}
              className="h-8 px-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Все ранги →
            </button>
          </div>
          <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{width: `${xpProgress}%`, background: `linear-gradient(90deg, ${rank.accentHex}, #19f0a4)`}}
            />
          </div>
        </section>

        <section className="rounded-[24px] bg-[#101618] border border-white/[0.07] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Ticket className="w-4 h-4 text-[#f5b935]" />
              <span>Активация ваучера</span>
            </h2>
            <span className="text-[11px] text-[#19f0a4] font-semibold">С Бронза 1</span>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={voucherInput}
              onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
              placeholder="Промокод"
              className="flex-1 min-w-0 h-10 rounded-xl bg-[#161e21] border border-white/[0.08] px-3 text-xs font-mono-num uppercase text-white focus:outline-none focus:border-[#19f0a4]/50"
            />
            <button
              type="button"
              onClick={async () => {
                if (await onRedeemVoucher(voucherInput)) setVoucherInput('');
              }}
              className="btn-shimmer h-10 px-4 rounded-xl emerald-cta text-xs font-extrabold shrink-0 cursor-pointer"
            >
              Активировать
            </button>
          </div>
        </section>
      </div>

      {/* Подробная статистика Card matching Screenshot 2 */}
      <section className="rounded-[24px] bg-[#101618] border border-white/[0.07] p-4 space-y-3.5">
        <h2 className="text-base font-extrabold text-white flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-[#8b9a9e]" />
          <span>Подробная статистика</span>
        </h2>

        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-full bg-[#161e21]">
          <button
            type="button"
            onClick={() => setStatTab('balance')}
            className={`h-9 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              statTab === 'balance' ? 'emerald-cta' : 'text-[#8b9a9e] hover:text-white'
            }`}
          >
            Баланс
          </button>
          <button
            type="button"
            onClick={() => setStatTab('withdrawals')}
            className={`h-9 rounded-full text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
              statTab === 'withdrawals' ? 'emerald-cta' : 'text-[#8b9a9e] hover:text-white'
            }`}
          >
            <span>Выводы</span>
            {pendingWithdrawals > 0 && (
              <span className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold flex items-center justify-center ${
                statTab === 'withdrawals' ? 'bg-[#041911] text-[#19f0a4]' : 'bg-amber-400 text-[#231400]'
              }`}>
                {pendingWithdrawals}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setStatTab('giveaways')}
            className={`h-9 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              statTab === 'giveaways' ? 'emerald-cta' : 'text-[#8b9a9e] hover:text-white'
            }`}
          >
            Мои розыгрыши
          </button>
        </div>

        {statTab === 'balance' && (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-gradient-to-br from-[#0e362a] to-[#12191b] border border-white/[0.05] p-3.5">
                <p className="text-2xl font-extrabold text-white tabular-nums">{totalActions}</p>
                <p className="text-xs text-[#8b9a9e] mt-0.5">Всего действий</p>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-[#103624] to-[#12191b] border border-white/[0.05] p-3.5">
                <p className="text-2xl font-extrabold text-white tabular-nums">{depositsCount}</p>
                <p className="text-xs text-[#8b9a9e] mt-0.5">Поступления</p>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-[#3a161d] to-[#12191b] border border-white/[0.05] p-3.5">
                <p className="text-2xl font-extrabold text-white tabular-nums">{spentCount}</p>
                <p className="text-xs text-[#8b9a9e] mt-0.5">Списания</p>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-[#112639] to-[#12191b] border border-white/[0.05] p-3.5">
                <p className="text-2xl font-extrabold text-white tabular-nums">{withdrawalsCount}</p>
                <p className="text-xs text-[#8b9a9e] mt-0.5">Выводы</p>
              </div>
            </div>

            <p className="text-[11px] text-[#7c8c90] leading-relaxed">
              Здесь показаны реальные списания, пополнения и статусы вывода. Выполненный вывод отмечается отдельно и не считается повторным списанием.
            </p>

            <div className="space-y-1.5">
              {transactions.length === 0 ? (
                <div className="py-5 text-center">
                  <p className="text-xs text-[#8b9a9e]">История операций пока пуста</p>
                </div>
              ) : (
                visibleTransactions.map((tx, idx) => {
                  const isOpen = expandedTx === tx.id;
                  const pos = tx.amount > 0;
                  const timeStr = new Date(tx.createdAt).toLocaleTimeString('ru-RU', {
                    hour: '2-digit',
                    minute: '2-digit',
                  });
                  return (
                    <div
                      key={`${tx.id}-${tx.createdAt}-${idx}`}
                      className={`rounded-2xl px-3 py-2.5 border transition-colors ${
                        pos
                          ? 'bg-gradient-to-r from-[#0d1c17] to-[#12191b] border-[#19f0a4]/12'
                          : 'bg-gradient-to-r from-[#1c1013] to-[#141719] border-red-400/12'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedTx(isOpen ? null : tx.id)}
                        className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-white truncate">
                            {tx.title} <span className="text-[#8b9a9e] font-medium">{tx.subtitle}</span>
                          </p>
                          <p className="text-[11px] text-[#7b8b8f] mt-0.5 tabular-nums">
                            {new Date(tx.createdAt).toLocaleDateString('ru-RU', {day: '2-digit', month: '2-digit'})}, {timeStr}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`text-xs font-extrabold tabular-nums ${pos ? 'text-[#19f0a4]' : 'text-red-400'}`}>
                            {pos ? '+' : ''}
                            {formatStars(tx.amount)} STARS
                          </span>
                          <ChevronDown className={`w-4 h-4 text-[#8b9a9e] transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                        </div>
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{opacity: 0, height: 0}}
                            animate={{opacity: 1, height: 'auto'}}
                            exit={{opacity: 0, height: 0}}
                            className="overflow-hidden"
                          >
                            <div className="mt-2 rounded-xl bg-black/35 p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#cbd5e1]">
                              <span>{tx.details || `Операция ${tx.id} выполнена.`}</span>
                              <button
                                type="button"
                                onClick={() => onOpenSupportWithTx(tx.id)}
                                className="text-[#19f0a4] font-bold hover:underline whitespace-nowrap cursor-pointer"
                              >
                                Вопрос в поддержку →
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })
              )}
            </div>
            {txTotalPages > 1 && (
              <MiniPager
                page={safeTxPage}
                totalPages={txTotalPages}
                totalItems={transactions.length}
                onChange={(p) => {
                  setTxPage(p);
                  setExpandedTx(null);
                }}
              />
            )}
          </>
        )}

        {statTab === 'withdrawals' && (
          <div className="space-y-2.5">
            {withdrawals.length === 0 ? (
              <div className="rounded-2xl bg-[#161e21] p-6 text-center space-y-1">
                <p className="text-sm font-bold text-white">Заявок на вывод пока нет</p>
                <p className="text-xs text-[#8b9a9e]">Создайте заявку кнопкой «Вывести» выше — статус появится здесь.</p>
              </div>
            ) : (
              visibleWithdrawals.map((wd) => {
                const st = WD_STATUS_META[wd.status];
                const dt = new Date(wd.createdAt).toLocaleString('ru-RU', {
                  day: '2-digit',
                  month: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <div key={wd.id} className="rounded-2xl bg-[#161e21] border border-white/[0.05] p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono-num font-bold text-white">{wd.id}</span>
                        <span className="text-[10px] font-extrabold text-sky-300">{wd.method}</span>
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${st.cls}`}>
                          {st.label}
                        </span>
                      </div>
                      <p className="text-xs text-[#b5c2c5] mt-1 truncate">{wd.destination}</p>
                      {wd.rejectReason && (
                        <p className="text-[11px] text-red-300 mt-0.5 break-words">Причина отказа: {wd.rejectReason}</p>
                      )}
                      <p className="text-[11px] text-[#6f7e82] mt-0.5 tabular-nums">{dt}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-extrabold text-[#f5b935] tabular-nums flex items-center justify-end gap-1">
                        <StarGlyph className="w-3.5 h-3.5" />
                        {formatStars(wd.amount)}
                      </p>
                      <p className="text-[10px] text-[#8b9a9e]">Stars</p>
                    </div>
                  </div>
                );
              })
            )}
            {wdTotalPages > 1 && (
              <MiniPager
                page={safeWdPage}
                totalPages={wdTotalPages}
                totalItems={withdrawals.length}
                onChange={setWdPage}
              />
            )}
          </div>
        )}

        {statTab === 'giveaways' && (
          <div className="space-y-2.5">
            {visibleGiveaways.map((gw) => (
              <div key={gw.id} className="rounded-2xl bg-[#161e21] p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-white">{gw.title}</p>
                  <p className="text-xs text-[#8b9a9e] mt-0.5">
                    Участников: {gw.participants} · {gw.status === 'active' ? 'Активен' : 'Завершён'}
                  </p>
                </div>
                <span className="text-sm font-extrabold text-[#f5b935] tabular-nums flex items-center gap-1">
                  <StarGlyph className="w-3.5 h-3.5" />
                  {formatStars(gw.prizeStars)}
                </span>
              </div>
            ))}
            {gwTotalPages > 1 && (
              <MiniPager
                page={safeGwPage}
                totalPages={gwTotalPages}
                totalItems={giveaways.length}
                onChange={setGwPage}
              />
            )}
          </div>
        )}
      </section>

      {/* Platform Rules (Collapsible) */}
      <section className="rounded-[24px] bg-[#101618] border border-white/[0.07] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowRules((v) => !v)}
          className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-white/[0.06] text-[#cbd5e1] flex items-center justify-center shrink-0">
              <ScrollText className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-white">Правила платформы</h2>
              <p className="text-[11px] text-[#8b9a9e]">Условия использования Vortex Stars</p>
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-[#8b9a9e] shrink-0 transition-transform duration-200 ${
              showRules ? 'rotate-180' : ''
            }`}
          />
        </button>

        <AnimatePresence initial={false}>
          {showRules && (
            <motion.div
              initial={{opacity: 0, height: 0}}
              animate={{opacity: 1, height: 'auto'}}
              exit={{opacity: 0, height: 0}}
              transition={{duration: 0.22}}
              className="overflow-hidden"
            >
              <div className="px-4 pb-4 pt-1 border-t border-white/[0.06] space-y-2.5 text-xs text-[#b5c2c5] leading-relaxed">
                <div>
                  <p className="font-bold text-white">1. Общие положения</p>
                  <p className="mt-0.5">
                    Пользоваться платформой могут лица, достигшие возраста, разрешённого законодательством их страны. Играя в Vortex Stars, вы соглашаетесь с настоящими правилами.
                  </p>
                </div>
                <div>
                  <p className="font-bold text-white">2. Баланс Stars и пополнение</p>
                  <p className="mt-0.5">
                    Пополнение доступно через Telegram Stars, TON или напрямую через администратора в разделе «Поддержка». Не передавайте доступ к аккаунту третьим лицам.
                  </p>
                </div>
                <div>
                  <p className="font-bold text-white">3. Честная игра и ранги</p>
                  <p className="mt-0.5">
                    Запрещено использование багов, мультиаккаунтов и автоматизации. Ранг (Бронза 1 → Алмаз 3) и размер рейкбека рассчитываются автоматически на основании игрового опыта.
                  </p>
                </div>
                <div>
                  <p className="font-bold text-white">4. Вывод подарков из NFT-кейса</p>
                  <p className="mt-0.5">
                    Вывод подарка, полученного из бесплатного «NFT-кейса», доступен после приглашения друга с активной подпиской Telegram Premium и наличием NFT в профиле.
                  </p>
                </div>
                <div>
                  <p className="font-bold text-white">5. Блокировки и поддержка</p>
                  <p className="mt-0.5">
                    При нарушении правил администрация вправе ограничить доступ к выводу или аккаунту. По всем спорным вопросам обращайтесь в раздел «Поддержка».
                  </p>
                </div>
                <p className="text-[11px] text-[#6f7e82] italic pt-1">
                  Базовая редакция — будет обновлена вашим текстом правил.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {showWithdraw && (
        <ModalShell title="Вывод Stars" onClose={() => setShowWithdraw(false)}>
          <div className="space-y-3">
            <p className="text-xs text-[#8b9a9e]">
              Доступно: <strong className="text-white tabular-nums">{formatStars(balance)} Stars</strong>
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setWithdrawMethod('TON')}
                className={`h-11 rounded-2xl border text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  withdrawMethod === 'TON'
                    ? 'bg-[#0098ea]/20 border-[#0098ea]/60 text-sky-200'
                    : 'bg-[#161e21] border-white/[0.08] text-[#8b9a9e] hover:text-white'
                }`}
              >
                <TonGlyph className="w-4 h-4" />
                <span>TON</span>
              </button>
              <button
                type="button"
                onClick={() => setWithdrawMethod('STARS')}
                className={`h-11 rounded-2xl border text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  withdrawMethod === 'STARS'
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                    : 'bg-[#161e21] border-white/[0.08] text-[#8b9a9e] hover:text-white'
                }`}
              >
                <StarGlyph className="w-4 h-4 text-[#f5b935]" />
                <span>STARS</span>
              </button>
            </div>
            <input
              type="number"
              min={50}
              value={withdrawAmt}
              onChange={(e) => setWithdrawAmt(e.target.value)}
              placeholder="Сумма от 50 Stars"
              className="w-full h-12 rounded-2xl bg-[#161e21] border border-white/[0.08] px-4 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
            />
            <input
              type="text"
              value={withdrawAddr}
              onChange={(e) => setWithdrawAddr(e.target.value)}
              placeholder={withdrawMethod === 'TON' ? 'TON адрес кошелька' : 'Telegram @username'}
              className="w-full h-12 rounded-2xl bg-[#161e21] border border-white/[0.08] px-4 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
            />
            <button
              type="button"
              onClick={() => {
                if (onRequestWithdraw(Number(withdrawAmt) || 0, withdrawAddr, withdrawMethod)) {
                  setShowWithdraw(false);
                  setStatTab('withdrawals');
                }
              }}
              className="btn-shimmer w-full h-12 rounded-2xl emerald-cta font-extrabold text-sm cursor-pointer"
            >
              Создать заявку ({withdrawMethod})
            </button>
          </div>
        </ModalShell>
      )}

      {showGiveaway && (
        <ModalShell title="Создать розыгрыш" onClose={() => setShowGiveaway(false)}>
          <div className="space-y-3">
            <input
              type="text"
              value={gwTitle}
              onChange={(e) => setGwTitle(e.target.value)}
              placeholder="Название розыгрыша"
              className="w-full h-12 rounded-2xl bg-[#161e21] border border-white/[0.08] px-4 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
            />
            <input
              type="number"
              min={50}
              value={gwPrize}
              onChange={(e) => setGwPrize(e.target.value)}
              placeholder="Призовой фонд (от 50 Stars)"
              className="w-full h-12 rounded-2xl bg-[#161e21] border border-white/[0.08] px-4 text-sm text-white focus:outline-none focus:border-[#19f0a4]/50"
            />
            <button
              type="button"
              onClick={() => {
                if (onCreateGiveaway(gwTitle, Number(gwPrize) || 50)) {
                  setGwTitle('');
                  setShowGiveaway(false);
                }
              }}
              className="btn-shimmer w-full h-12 rounded-2xl emerald-cta font-extrabold text-sm cursor-pointer"
            >
              Запустить розыгрыш
            </button>
          </div>
        </ModalShell>
      )}

      {showRanks && (
        <ModalShell title="Ранги: Бронза 1 → Алмаз 3" onClose={() => setShowRanks(false)}>
          <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
            {RANK_LADDER.map((r) => {
              const reached = xp >= r.minXp;
              const isCurrent = r.id === rank.id;
              return (
                <div
                  key={r.id}
                  className={`rounded-2xl p-3 border transition-colors ${
                    isCurrent
                      ? 'bg-[#19f0a4]/10 border-[#19f0a4]/45'
                      : reached
                      ? 'bg-[#161e21] border-white/[0.12]'
                      : 'bg-[#0e1315] border-white/[0.05] opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-extrabold ${r.badgeCls}`}>
                      {r.label}
                    </span>
                    <span className="text-[11px] font-mono-num text-[#8b9a9e]">
                      {isCurrent ? 'Текущий' : `${formatStars(r.minXp)} XP`}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {r.perks.map((p) => (
                      <span key={p} className="text-[11px] text-[#cbd5e1] bg-black/30 px-2 py-0.5 rounded-lg">
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </ModalShell>
      )}

      {lockedNftGift && (
        <ModalShell title="Условие вывода NFT" onClose={() => setLockedNftGift(null)}>
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#161e21] p-3.5 flex items-center gap-3">
              <GiftIcon name={lockedNftGift.icon} className="w-14 h-14 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-white truncate">{lockedNftGift.name}</p>
                <p className="text-xs text-[#8b9a9e] mt-0.5">
                  Выбит из бесплатного «NFT-кейса» · ценность {formatStars(lockedNftGift.price)} ★
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="rounded-2xl bg-[#161e21] border border-white/[0.07] p-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-white">1. Друг с Telegram Premium</p>
                  <p className="text-[11px] text-[#8b9a9e]">Пригласите по ссылке друга с активной подпиской</p>
                </div>
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                    nftRefCheck.premiumFriendInvited
                      ? 'bg-[#19f0a4]/20 text-[#19f0a4]'
                      : 'bg-white/[0.06] text-[#8b9a9e]'
                  }`}
                >
                  {nftRefCheck.premiumFriendInvited ? <Check className="w-4 h-4" /> : '—'}
                </span>
              </div>

              <div className="rounded-2xl bg-[#161e21] border border-white/[0.07] p-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-white">2. У друга есть NFT в профиле Telegram</p>
                  <p className="text-[11px] text-[#8b9a9e]">Проверяется ботом через Telegram Profile Gifts</p>
                </div>
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                    nftRefCheck.friendHasNftInProfile
                      ? 'bg-[#19f0a4]/20 text-[#19f0a4]'
                      : 'bg-white/[0.06] text-[#8b9a9e]'
                  }`}
                >
                  {nftRefCheck.friendHasNftInProfile ? <Check className="w-4 h-4" /> : '—'}
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-[#0e1315] border border-white/[0.08] p-2.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono-num text-[#cbd5e1] truncate">{inviteLink}</span>
              <button
                type="button"
                onClick={copyInviteLink}
                className="h-8 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Копировать</span>
              </button>
            </div>

            <p className="text-[11px] text-[#8b9a9e] leading-relaxed">
              После того как друг перейдёт по ссылке, бот автоматически проверит Premium-статус и наличие NFT в профиле. Администратор также может подтвердить проверку вручную в карточке игрока.
            </p>
          </div>
        </ModalShell>
      )}
    </div>
  );
}

function MiniPager({
  page,
  totalPages,
  totalItems,
  onChange,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  onChange: (next: number) => void;
}) {
  const start = Math.max(1, Math.min(page - 1, totalPages - 2));
  const pages: number[] = [];
  for (let i = start; i <= Math.min(totalPages, start + 2); i++) {
    pages.push(i);
  }
  return (
    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
      <span className="text-[11px] text-[#6f7e82] tabular-nums">
        Стр. {page} из {totalPages} · {totalItems} записей
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(Math.max(1, page - 1))}
          className="h-7 w-7 rounded-lg bg-[#161e21] hover:bg-[#222c30] text-[#cbd5e1] flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-default"
          aria-label="Предыдущая страница"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            className={`h-7 min-w-[28px] px-1.5 rounded-lg text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
              p === page
                ? 'bg-[#19f0a4] text-[#041911]'
                : 'bg-[#161e21] hover:bg-[#222c30] text-[#cbd5e1]'
            }`}
          >
            {p}
          </button>
        ))}
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          className="h-7 w-7 rounded-lg bg-[#161e21] hover:bg-[#222c30] text-[#cbd5e1] flex items-center justify-center cursor-pointer disabled:opacity-35 disabled:cursor-default"
          aria-label="Следующая страница"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
