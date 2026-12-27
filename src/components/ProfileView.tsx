import {AnimatePresence, motion} from 'framer-motion';
import {useState} from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crown,
  Lock,
  ScrollText,
  Ticket,
  Unlock,
} from 'lucide-react';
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

export function ProfileView({
  userName,
  userHandle,
  isTelegramApp,
  tgUserId,
  tgPhotoUrl,
  activeRole,
  balance,
  xp,
  totalTurnover,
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

  const inviteLink = `https://t.me/VortexStarsBot?start=nftref_${tgUserId || 'owner'}`;

  const copyInviteLink = () => {
    navigator.clipboard?.writeText(inviteLink).catch(() => {});
    showToast('Ссылка-приглашение скопирована', 'emerald');
  };

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      {/* Header Identity Card */}
      <div className="flex flex-col items-center text-center pt-2 pb-1">
        <div className="relative">
          {tgPhotoUrl && !avatarFailed ? (
            <img
              src={tgPhotoUrl}
              alt={userName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className={`w-24 h-24 rounded-full object-cover border-2 shadow-xl ${rank.frameCls}`}
            />
          ) : (
            <div
              className={`w-24 h-24 rounded-full bg-gradient-to-br from-[#19f0a4]/40 via-slate-800 to-emerald-950 border-2 flex items-center justify-center text-2xl font-display font-extrabold text-white shadow-xl ${rank.frameCls}`}
            >
              {userName.slice(0, 2).toUpperCase() || 'VS'}
            </div>
          )}
          <span className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[#1b2226] border border-white/15 flex items-center justify-center text-slate-200">
            <TonGlyph className="w-4 h-4" />
          </span>
        </div>
        <h1 className="font-display text-xl font-extrabold text-white mt-3">{userName}</h1>
        <p className="text-sm text-[#8b9a9e] flex flex-wrap items-center justify-center gap-2 mt-1">
          <span>{userHandle}</span>
          <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold inline-flex items-center gap-1 ${rank.badgeCls}`}>
            <Crown className="w-3 h-3" />
            {rank.label}
          </span>
          <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${roleInfo.badgeCls}`}>
            {roleInfo.label}
          </span>
        </p>
        {isTelegramApp && tgUserId ? (
          <p className="text-[11px] text-[#19f0a4]/85 mt-1 font-mono-num">
            Telegram Mini App · ID {tgUserId}
          </p>
        ) : null}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-4 mt-5 w-full max-w-lg">
          <div>
            <p className="text-xl font-extrabold text-[#19f0a4] tabular-nums">{formatStars(totalTurnover)}</p>
            <p className="text-xs text-[#8b9a9e]">Оборот Stars</p>
          </div>
          <div>
            <p className="text-xl font-extrabold text-white tabular-nums">{winsCount}</p>
            <p className="text-xs text-[#8b9a9e]">Побед</p>
          </div>
          <div>
            <p className="text-xl font-extrabold text-white tabular-nums">{daysWithUs}</p>
            <p className="text-xs text-[#8b9a9e]">Дней с нами</p>
          </div>
          <div>
            <p className="text-xl font-extrabold text-white tabular-nums flex items-center justify-center gap-1">
              <StarGlyph className="w-4 h-4 text-[#f5b935]" />
              {formatStars(bestWin)}
            </p>
            <p className="text-xs text-[#8b9a9e]">Лучший выигрыш</p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <motion.button
          type="button"
          whileTap={{scale: 0.97}}
          onClick={() => setShowGiveaway(true)}
          className="h-12 rounded-2xl bg-gradient-to-r from-[#f6be3c] to-[#f1a429] text-[#281700] font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span>Создать розыгрыш</span>
          <StarGlyph className="w-3.5 h-3.5" />
          <span>50</span>
        </motion.button>
        <motion.button
          type="button"
          whileTap={{scale: 0.97}}
          onClick={() => setShowWithdraw(true)}
          className="h-12 rounded-2xl bg-[#1a2225] hover:bg-[#232d31] text-white font-bold text-sm cursor-pointer"
        >
          Вывести
        </motion.button>
      </div>

      {/* Inventory */}
      <section className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-white">Мои подарки</h2>
          <span className="text-xs text-[#8b9a9e]">{inventory.length} шт.</span>
        </div>

        {inventory.length === 0 ? (
          <p className="text-sm text-[#8b9a9e] py-4 text-center">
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
                  className={`rounded-2xl bg-gradient-to-b ${st.cardBg} border ${st.border} p-3 flex flex-col items-center text-center gap-2`}
                >
                  <div className="w-full flex items-center justify-between">
                    <span className="text-[10px] font-bold text-[#19f0a4]">
                      {g.isNft || g.price >= 250 ? 'NFT' : 'Подарок'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleLock(g.instanceId)}
                      className="text-slate-300 hover:text-white cursor-pointer"
                      aria-label={g.locked ? 'Разблокировать' : 'Заблокировать'}
                    >
                      {g.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5 opacity-60" />}
                    </button>
                  </div>
                  <GiftIcon name={g.icon} className="w-16 h-16" />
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
                      className="w-full h-8 rounded-xl bg-[#19f0a4]/18 hover:bg-[#19f0a4]/28 border border-[#19f0a4]/35 text-[11px] font-extrabold text-[#19f0a4] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <ArrowUpRight className="w-3 h-3" />
                      <span>Вывести NFT</span>
                    </button>
                    <button
                      type="button"
                      disabled={g.locked}
                      onClick={() => onSellGift(g.instanceId)}
                      className="w-full h-8 rounded-xl bg-black/35 hover:bg-black/55 text-[11px] font-bold text-[#f5b935] tabular-nums flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <span>Продать за</span>
                      <span>{formatStars(g.price)}</span>
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={onOpenCases}
            className="btn-shimmer h-11 rounded-2xl emerald-cta text-sm font-extrabold cursor-pointer"
          >
            Пополнить подарки
          </button>
          <button
            type="button"
            onClick={onOpenCases}
            className="h-11 rounded-2xl bg-[#1c2427] hover:bg-[#263034] text-sm font-bold text-white cursor-pointer"
          >
            Оценить подарок
          </button>
        </div>
      </section>

      {/* Rank Progress & Perks Card (Bronze 1 → Diamond 3) */}
      <section className="rounded-3xl bg-[#101618] border border-white/[0.08] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${rank.badgeCls}`}>
              <Crown className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-white flex items-center gap-2">
                <span>{rank.label}</span>
                {rank.vipSupport && (
                  <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-300/45 text-[10px] font-extrabold text-cyan-200">
                    VIP
                  </span>
                )}
              </h2>
              <p className="text-xs text-[#8b9a9e] font-mono-num">
                {nextRank
                  ? `${formatStars(xp)} / ${formatStars(nextRank.minXp)} XP до «${nextRank.label}»`
                  : `${formatStars(xp)} XP · Максимальный уровень`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowRanks(true)}
            className="h-9 px-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Все ранги →
          </button>
        </div>

        <div className="h-2.5 rounded-full bg-white/[0.06] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{width: `${xpProgress}%`, background: `linear-gradient(90deg, ${rank.accentHex}, #19f0a4)`}}
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {rank.perks.map((perk) => (
            <span
              key={perk}
              className="px-2.5 py-1 rounded-xl bg-white/[0.05] text-[11px] font-semibold text-[#cbd5e1]"
            >
              {perk}
            </span>
          ))}
        </div>
      </section>

      {/* Vouchers (Unlocked from Bronze 1) */}
      <section className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <Ticket className="w-4 h-4 text-[#f5b935]" />
            <span>Активация ваучера</span>
          </h2>
          <span className="text-[11px] text-[#19f0a4] font-semibold">Доступно с Бронза 1</span>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={voucherInput}
            onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
            placeholder="Код (например, BRONZE100)"
            className="flex-1 h-11 rounded-2xl bg-[#161e21] border border-white/[0.08] px-3.5 text-sm font-mono-num uppercase text-white focus:outline-none focus:border-[#19f0a4]/50"
          />
          <button
            type="button"
            onClick={async () => {
              if (await onRedeemVoucher(voucherInput)) setVoucherInput('');
            }}
            className="btn-shimmer h-11 px-5 rounded-2xl emerald-cta text-xs font-extrabold shrink-0 cursor-pointer"
          >
            Активировать
          </button>
        </div>
      </section>

      {/* Rakeback */}
      <section className="rounded-3xl bg-gradient-to-r from-[#0e2920] to-[#101618] border border-[#19f0a4]/20 p-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-white">Рейкбек {rank.rakebackPct}%</h2>
          <p className="text-xs text-[#8b9a9e] mt-0.5">
            Накоплено с оборота ({rank.label}):{' '}
            <strong className="text-[#19f0a4] tabular-nums">{formatStars(rakeback)} Stars</strong>
          </p>
          <p className="text-[11px] text-[#8b9a9e] mt-0.5">
            {new Date().getDay() === 6 ? 'Сегодня суббота — можно забрать' : 'Доступно каждую субботу'}
          </p>
        </div>
        <motion.button
          type="button"
          whileTap={{scale: 0.94}}
          disabled={rakeback < 0.1 || new Date().getDay() !== 6}
          onClick={onClaimRakeback}
          className="btn-shimmer h-10 px-5 rounded-full emerald-cta text-xs font-extrabold cursor-pointer disabled:opacity-45 shrink-0"
        >
          {new Date().getDay() === 6 ? 'Забрать' : 'В субботу'}
        </motion.button>
      </section>

      {/* Referrals Card */}
      <section className="rounded-3xl bg-gradient-to-br from-[#0e2c22] via-[#121d1a] to-[#0f1618] border border-white/[0.08] p-4 space-y-3">
        <div>
          <h2 className="text-base font-extrabold text-white">Реферальная программа</h2>
          <p className="text-xs text-[#8b9a9e] mt-0.5">15% от заработка приложения</p>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-black/25 p-3">
            <p className="text-xl font-extrabold text-white tabular-nums">{totalReferrals}</p>
            <p className="text-xs text-[#8b9a9e]">Рефералов</p>
          </div>
          <div className="rounded-2xl bg-black/25 p-3">
            <p className="text-xl font-extrabold text-white tabular-nums flex items-center gap-1">
              {formatStars(totalRefEarned)}
              <StarGlyph className="w-4 h-4 text-slate-300" />
            </p>
            <p className="text-xs text-[#8b9a9e]">Stars заработано</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenReferrals}
          className="h-10 px-4 rounded-full bg-[#19f0a4]/15 hover:bg-[#19f0a4]/25 border border-[#19f0a4]/30 text-sm font-bold text-[#19f0a4] inline-flex items-center gap-1.5 cursor-pointer"
        >
          <span>Перейти в раздел</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </section>

      {/* Stats & History */}
      <section className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 space-y-3.5">
        <h2 className="text-base font-extrabold text-white">Подробная статистика</h2>

        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#161e21]">
          <button
            type="button"
            onClick={() => setStatTab('balance')}
            className={`h-10 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              statTab === 'balance' ? 'emerald-cta' : 'text-[#8b9a9e] hover:text-white'
            }`}
          >
            Баланс
          </button>
          <button
            type="button"
            onClick={() => setStatTab('withdrawals')}
            className={`h-10 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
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
            className={`h-10 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              statTab === 'giveaways' ? 'emerald-cta' : 'text-[#8b9a9e] hover:text-white'
            }`}
          >
            Розыгрыши
          </button>
        </div>

        {statTab === 'balance' && (
          <>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-gradient-to-br from-[#0e3529] to-[#131a1c] border border-white/[0.05] p-3.5">
                <p className="text-2xl font-extrabold text-white tabular-nums">{totalActions}</p>
                <p className="text-xs text-[#8b9a9e]">Всего действий</p>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-[#103323] to-[#131a1c] border border-white/[0.05] p-3.5">
                <p className="text-2xl font-extrabold text-white tabular-nums">{depositsCount}</p>
                <p className="text-xs text-[#8b9a9e]">Поступления</p>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-[#35171d] to-[#131a1c] border border-white/[0.05] p-3.5">
                <p className="text-2xl font-extrabold text-white tabular-nums">{spentCount}</p>
                <p className="text-xs text-[#8b9a9e]">Списания</p>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-[#122638] to-[#131a1c] border border-white/[0.05] p-3.5">
                <p className="text-2xl font-extrabold text-white tabular-nums">{withdrawalsCount}</p>
                <p className="text-xs text-[#8b9a9e]">Выводы</p>
              </div>
            </div>

            <div className="divide-y divide-white/[0.06] -mx-1">
              {transactions.length === 0 ? (
                <div className="py-6 text-center">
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
                    <div key={`${tx.id}-${tx.createdAt}-${idx}`} className="py-2.5 px-1">
                      <button
                        type="button"
                        onClick={() => setExpandedTx(isOpen ? null : tx.id)}
                        className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white truncate">
                            {tx.title} <span className="text-[#6f7e82] font-medium">· {tx.subtitle}</span>
                          </p>
                          <p className="text-xs text-[#8b9a9e] mt-0.5 tabular-nums">
                            {new Date(tx.createdAt).toLocaleDateString('ru-RU', {day: '2-digit', month: '2-digit'})}, {timeStr} · {tx.id}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className={`text-xs sm:text-sm font-extrabold tabular-nums ${pos ? 'text-[#19f0a4]' : 'text-red-400'}`}>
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
                            <div className="mt-2 rounded-2xl bg-[#161e21] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#cbd5e1]">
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
      <section className="rounded-3xl bg-[#101618] border border-white/[0.07] overflow-hidden">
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
