import {motion} from 'framer-motion';
import {useEffect, useState} from 'react';
import {Check, Crown, Gift, LifeBuoy, Lock, Megaphone, Trophy, Users, X} from 'lucide-react';
import {BANNER_THEMES, getNextRank, getRankForXp} from '../data/catalog';
import {formatStars} from '../store/useGameStore';
import type {BroadcastItem, GameId, Giveaway, MainTab, PromoBanner} from '../types/app';
import {GiftIcon, StarGlyph} from './GiftIcon';
import {ModalShell} from './Modals';

interface HomeViewProps {
  banners: PromoBanner[];
  disabledGames: GameId[];
  giveaways: Giveaway[];
  joinedGiveawayIds: string[];
  xp: number;
  streakDays: number;
  lastStreakClaimDate: string;
  claimedCalendarDays: number[];
  bestWin: number;
  winsCount: number;
  totalTurnover: number;
  daysWithUs: number;
  onOpenGame: (game: GameId) => void;
  onNavigateTab: (tab: MainTab) => void;
  onClaimStreak: () => void;
  onClaimCalendarDay: (day: number, reward: number) => void;
  onOpenCase: (caseId: string) => void;
  onJoinGiveaway: (id: string, confirmedChannelIds?: string[]) => Promise<{ok: boolean; error?: string}> | void;
  onCreateGiveaway: (title: string, prizeStars: number) => boolean;
}

function formatCountdown(ms: number): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(safe / 86400);
  const h = Math.floor((safe % 86400) / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (d > 0) return `${d} дн. ${pad(h)}:${pad(m)}:${pad(s)}`;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

const CALENDAR_REWARDS = [
  {day: 1, reward: 25},
  {day: 2, reward: 40},
  {day: 3, reward: 60},
  {day: 4, reward: 85},
  {day: 5, reward: 120},
  {day: 6, reward: 160},
  {day: 7, reward: 250},
];

const containerVars = {
  hidden: {opacity: 0},
  show: {
    opacity: 1,
    transition: {staggerChildren: 0.045},
  },
};

const tileVars = {
  hidden: {opacity: 0, y: 18, scale: 0.94},
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {type: 'spring' as const, stiffness: 320, damping: 24},
  },
};

export function HomeView({
  banners,
  disabledGames,
  giveaways,
  joinedGiveawayIds,
  xp,
  streakDays: _streakDays,
  lastStreakClaimDate: _lastStreakClaimDate,
  claimedCalendarDays,
  bestWin,
  winsCount,
  totalTurnover,
  daysWithUs,
  onOpenGame,
  onNavigateTab,
  onClaimStreak: _onClaimStreak,
  onClaimCalendarDay,
  onOpenCase,
  onJoinGiveaway,
  onCreateGiveaway,
}: HomeViewProps) {
  const [now, setNow] = useState(Date.now());
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [serverBanners, setServerBanners] = useState<PromoBanner[]>([]);
  const [broadcasts, setBroadcasts] = useState<BroadcastItem[]>([]);
  const [dismissedBroadcastIds, setDismissedBroadcastIds] = useState<string[]>([]);
  const [modal, setModal] = useState<'calendar' | 'recap' | 'giveaways' | null>(null);
  const [gwTitle, setGwTitle] = useState('');
  const [gwPrize, setGwPrize] = useState('50');
  const [confirmedChannels, setConfirmedChannels] = useState<Record<string, string[]>>({});

  const activeGiveaways = giveaways.filter((g) => g.status === 'active');
  const isDisabled = (id: GameId) => disabledGames.includes(id);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const nowMs = Date.now();
    const cached = (window as unknown as {
      __vsFeedCache?: {at: number; banners: PromoBanner[]; broadcasts: BroadcastItem[]};
    }).__vsFeedCache;
    if (cached && nowMs - cached.at < 60_000) {
      setServerBanners(cached.banners);
      setBroadcasts(cached.broadcasts);
      return;
    }
    fetch('/api/public-feed')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: {banners?: PromoBanner[]; broadcasts?: BroadcastItem[]} | null) => {
        if (!data) return;
        const bns = Array.isArray(data.banners) ? data.banners : [];
        const bcs = Array.isArray(data.broadcasts) ? data.broadcasts : [];
        setServerBanners(bns);
        setBroadcasts(bcs);
        (window as unknown as {
          __vsFeedCache?: {at: number; banners: PromoBanner[]; broadcasts: BroadcastItem[]};
        }).__vsFeedCache = {at: Date.now(), banners: bns, broadcasts: bcs};
      })
      .catch(() => {});
  }, []);

  const newYearTarget = new Date('2027-01-01T00:00:00').getTime();
  const mergedBanners = [...serverBanners, ...banners.filter((b) => !serverBanners.some((sb) => sb.id === b.id))];
  const activeBanners = mergedBanners.filter(
    (b) => b.active && b.id !== 'bn-newyear-2027' && !dismissedIds.includes(b.id),
  );
  const latestBroadcast = broadcasts.find((bc) => !dismissedBroadcastIds.includes(bc.id)) || null;
  const rank = getRankForXp(xp);
  const nextRank = getNextRank(xp);
  const xpProgress = nextRank
    ? Math.min(100, Math.max(4, Math.round(((xp - rank.minXp) / (nextRank.minXp - rank.minXp)) * 100)))
    : 100;

  const triggerBannerTarget = (target: PromoBanner['target']) => {
    if (target === 'cases:newyear') onOpenCase('newyear');
    else if (target === 'game:crash') onOpenGame('crash');
    else if (target === 'game:upgrader') onOpenGame('upgrader');
    else if (target === 'tab:cases') onNavigateTab('cases');
    else if (target === 'tab:leaders') onNavigateTab('leaders');
    else if (target === 'tab:support') onNavigateTab('support');
  };

  return (
    <div className="space-y-3.5">
      {/* Latest Admin Broadcast Announcement */}
      {latestBroadcast && (
        <motion.div
          initial={{opacity: 0, y: -8}}
          animate={{opacity: 1, y: 0}}
          className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#0e2d25] via-[#122026] to-[#1a162c] border border-[#19f0a4]/30 p-4 pr-10 space-y-2.5"
        >
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#19f0a4]/18 text-[#19f0a4] flex items-center justify-center shrink-0 mt-0.5">
              <Megaphone className="w-4 h-4" />
            </span>
            <div className="min-w-0 space-y-1 flex-1">
              {latestBroadcast.title && (
                <p className="text-sm font-extrabold text-white">{latestBroadcast.title}</p>
              )}
              <p className="text-xs text-[#cbd5e1] whitespace-pre-wrap leading-relaxed">
                {latestBroadcast.text}
              </p>
              {latestBroadcast.imageUrl && (
                <img
                  src={latestBroadcast.imageUrl}
                  alt={latestBroadcast.title || 'Объявление'}
                  referrerPolicy="no-referrer"
                  className="mt-2 w-full max-h-56 object-cover rounded-2xl border border-white/10"
                />
              )}
              {latestBroadcast.buttonText && latestBroadcast.buttonUrl && (
                <a
                  href={latestBroadcast.buttonUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center h-8 px-3.5 mt-1.5 rounded-full bg-[#19f0a4] text-[#041911] text-xs font-extrabold"
                >
                  {latestBroadcast.buttonText}
                </a>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDismissedBroadcastIds((prev) => [...prev, latestBroadcast.id])}
            className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-black/30 hover:bg-black/50 flex items-center justify-center text-white/70 hover:text-white cursor-pointer"
            aria-label="Скрыть объявление"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}

      {/* Hero Promo Banner matching Screenshot 4 ("Выполняй задания / Забирай билеты") */}
      <motion.button
        type="button"
        whileHover={{y: -2}}
        whileTap={{scale: 0.985}}
        onClick={() => setModal('calendar')}
        className="btn-shimmer w-full relative rounded-[24px] overflow-hidden bg-gradient-to-r from-[#d8234a] via-[#ef3e63] to-[#b5174d] border border-rose-300/30 px-4 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer shadow-[0_12px_30px_-10px_rgba(239,62,99,0.55)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-8 -top-8 w-44 h-44 rounded-full bg-white/15 blur-2xl"
        />
        <div className="relative z-10 min-w-0 space-y-1">
          <span className="inline-block px-3 py-1 rounded-xl bg-white text-[#d8234a] text-base sm:text-lg font-extrabold tracking-tight shadow-sm leading-tight">
            Выполняй задания
          </span>
          <p className="text-lg sm:text-xl font-extrabold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.28)] pl-0.5 leading-tight">
            Забирай билеты
          </p>
        </div>

        {/* Crisp Ruby VIP Book + Golden Star Coin Artwork */}
        <div className="relative z-10 w-24 h-16 sm:w-28 sm:h-20 shrink-0 flex items-center justify-center pointer-events-none">
          <svg viewBox="0 0 110 80" className="w-full h-full drop-shadow-[0_8px_14px_rgba(0,0,0,0.45)]">
            <defs>
              <linearGradient id="vipPassGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#9f1239" />
                <stop offset="100%" stopColor="#4c0519" />
              </linearGradient>
              <linearGradient id="goldCoinGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fde047" />
                <stop offset="55%" stopColor="#f59e0b" />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>
            <g transform="rotate(14 55 40)">
              <rect x="30" y="6" width="52" height="66" rx="8" fill="url(#vipPassGrad)" stroke="#fda4af" strokeWidth="1.5" strokeOpacity="0.6" />
              <rect x="34" y="10" width="44" height="58" rx="5" fill="none" stroke="#fbbf24" strokeWidth="1" strokeOpacity="0.45" />
              <polygon
                points="56,22 60,31 70,32 62,38 64,48 56,43 48,48 50,38 42,32 52,31"
                fill="url(#goldCoinGrad)"
              />
            </g>
            <circle cx="84" cy="56" r="14" fill="url(#goldCoinGrad)" stroke="#fef08a" strokeWidth="1.5" />
            <polygon
              points="84,48 86.2,52.8 91.4,53.4 87.5,57 88.6,62 84,59.4 79.4,62 80.5,57 76.6,53.4 81.8,52.8"
              fill="#78350f"
              opacity="0.55"
            />
            <circle cx="24" cy="20" r="3" fill="#fde047" opacity="0.85" />
            <circle cx="96" cy="18" r="2.2" fill="#ffffff" opacity="0.75" />
          </svg>
        </div>
      </motion.button>

      {/* Dynamic Owner-Created Promo Banners */}
      {activeBanners.map((bn) => {
        const theme = BANNER_THEMES[bn.theme] || BANNER_THEMES.emerald;
        return (
          <motion.div
            key={bn.id}
            initial={{opacity: 0, y: -10}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.3, ease: [0.16, 1, 0.3, 1]}}
            className={`relative rounded-3xl overflow-hidden bg-gradient-to-r ${theme.bg} border ${theme.border} p-4 flex items-center justify-between gap-3`}
          >
            {bn.imageUrl && (
              <>
                <img
                  src={bn.imageUrl}
                  alt={bn.title}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/82 via-black/58 to-black/28" />
              </>
            )}

            <div className="relative z-10 flex items-center gap-3.5 min-w-0">
              {!bn.imageUrl && (
                <div className="w-12 h-14 rounded-2xl bg-gradient-to-b from-white to-slate-100 text-slate-900 flex flex-col items-center justify-center shrink-0 shadow-lg overflow-hidden">
                  <div className="w-full bg-emerald-600 text-white text-[9px] font-extrabold text-center py-0.5 leading-none">
                    СЕЗОН
                  </div>
                  <div className="text-xl font-black leading-none mt-1 tabular-nums">27</div>
                </div>
              )}
              <div className="min-w-0">
                <p className={`text-base sm:text-lg font-extrabold truncate drop-shadow ${theme.accent}`}>
                  {bn.title}
                </p>
                <p className="text-xs text-slate-200 mt-0.5 truncate drop-shadow">
                  {bn.subtitle || `До финала · ${formatCountdown(newYearTarget - now)}`}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  <motion.button
                    type="button"
                    whileTap={{scale: 0.94}}
                    onClick={() => triggerBannerTarget(bn.target)}
                    className="h-7 px-3 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold text-white transition-colors cursor-pointer backdrop-blur-sm"
                  >
                    {bn.ctaLabel}
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={{scale: 0.94}}
                    onClick={() => setModal('recap')}
                    className="h-7 px-3 rounded-full bg-black/30 hover:bg-black/45 border border-sky-400/35 text-xs font-bold text-sky-200 flex items-center gap-1 transition-colors cursor-pointer backdrop-blur-sm"
                  >
                    <Trophy className="w-3 h-3" />
                    <span>Итоги</span>
                  </motion.button>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDismissedIds((prev) => [...prev, bn.id])}
              className="absolute top-2.5 right-2.5 z-10 w-7 h-7 rounded-full bg-black/40 hover:bg-black/60 flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
              aria-label="Скрыть баннер"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        );
      })}

      {/* 3x3 Vibrant Game Tiles Grid leading immediately below Hero Banner */}
      <section aria-label="Игровые режимы">
        <motion.div
          variants={containerVars}
          initial="hidden"
          animate="show"
          className="grid grid-cols-3 gap-2.5 sm:gap-3.5"
        >
          {/* 1. Апгрейдер */}
          <motion.button
            variants={tileVars}
            whileHover={{y: -4, scale: 1.02}}
            whileTap={{scale: 0.96}}
            type="button"
            onClick={() => onOpenGame('upgrader')}
            aria-label="Апгрейдер"
            className="btn-shimmer group relative aspect-[3/4] rounded-[22px] sm:rounded-3xl overflow-hidden bg-[#6d78f2] cursor-pointer ring-1 ring-white/25 shadow-lg"
          >
            <img
              src="/assets/aistudio/1000083077_3baeac6c.webp"
              alt="Апгрейдер"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover transition-transform duration-300 ${
                isDisabled('upgrader') ? 'grayscale-[0.7] blur-[1px]' : 'group-hover:scale-105'
              }`}
            />
            {isDisabled('upgrader') && <MaintenanceOverlay />}
          </motion.button>

          {/* 2. UFC */}
          <motion.button
            variants={tileVars}
            whileHover={{y: -4, scale: 1.02}}
            whileTap={{scale: 0.96}}
            type="button"
            onClick={() => onOpenGame('ufc')}
            aria-label="UFC"
            className="btn-shimmer group relative aspect-[3/4] rounded-[22px] sm:rounded-3xl overflow-hidden bg-[#de4545] cursor-pointer ring-1 ring-white/25 shadow-lg"
          >
            <img
              src="/assets/aistudio/1000083078_336b805b.webp"
              alt="UFC"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover transition-transform duration-300 ${
                isDisabled('ufc') ? 'grayscale-[0.7] blur-[1px]' : 'group-hover:scale-105'
              }`}
            />
            {isDisabled('ufc') && <MaintenanceOverlay />}
          </motion.button>

          {/* 3. PVP */}
          <motion.button
            variants={tileVars}
            whileHover={{y: -4, scale: 1.02}}
            whileTap={{scale: 0.96}}
            type="button"
            onClick={() => onOpenGame('pvp')}
            aria-label="PVP"
            className="btn-shimmer group relative aspect-[3/4] rounded-[22px] sm:rounded-3xl overflow-hidden bg-[#13c474] cursor-pointer ring-1 ring-white/25 shadow-lg"
          >
            <img
              src="/assets/aistudio/1000083079_8ee90eb7.webp"
              alt="PVP"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover transition-transform duration-300 ${
                isDisabled('pvp') ? 'grayscale-[0.7] blur-[1px]' : 'group-hover:scale-105'
              }`}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-[43.4%] -translate-x-1/2 -translate-y-1/2 w-[21%] aspect-square rounded-full bg-[#091c15] border-[1.5px] border-[#34d399]/70 flex items-center justify-center shadow-[0_2px_10px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:scale-105"
            >
              <span className="font-display font-black italic tracking-tighter text-[#19f0a4] text-[10px] sm:text-[13px] md:text-[15px] leading-none">
                VT
              </span>
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-[-5%] top-[53.5%] w-[16%] aspect-square rounded-full bg-[#15694e]/95 border border-white/15 flex items-center justify-center"
            >
              <span className="font-display font-black italic text-[#6ee7b7]/60 text-[8px] sm:text-[10px] -translate-x-[15%]">
                V
              </span>
            </div>
            {isDisabled('pvp') && <MaintenanceOverlay />}
          </motion.button>

          {/* 4. Ракетка */}
          <motion.button
            variants={tileVars}
            whileHover={{y: -4, scale: 1.02}}
            whileTap={{scale: 0.96}}
            type="button"
            onClick={() => onOpenGame('crash')}
            aria-label="Ракетка"
            className="btn-shimmer group relative aspect-[3/4] rounded-[22px] sm:rounded-3xl overflow-hidden bg-[#f43f5e] cursor-pointer ring-1 ring-white/25 shadow-lg"
          >
            <img
              src="/assets/aistudio/1000083070_3e3b1827.webp"
              alt="Ракетка"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover transition-transform duration-300 ${
                isDisabled('crash') ? 'grayscale-[0.7] blur-[1px]' : 'group-hover:scale-105'
              }`}
            />
            {isDisabled('crash') && <MaintenanceOverlay />}
          </motion.button>

          {/* 5. MineSlot */}
          <motion.button
            variants={tileVars}
            whileHover={{y: -4, scale: 1.02}}
            whileTap={{scale: 0.96}}
            type="button"
            onClick={() => onOpenGame('mineslot')}
            aria-label="MineSlot"
            className="btn-shimmer group relative aspect-[3/4] rounded-[22px] sm:rounded-3xl overflow-hidden bg-[#a78bfa] cursor-pointer ring-1 ring-white/30 shadow-lg"
          >
            <img
              src="/assets/aistudio/1000083071_c673b28d.webp"
              alt="MineSlot"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover transition-transform duration-300 ${
                isDisabled('mineslot') ? 'grayscale-[0.7] blur-[1px]' : 'group-hover:scale-105'
              }`}
            />
            {isDisabled('mineslot') && <MaintenanceOverlay />}
          </motion.button>

          {/* 6. Кирка */}
          <motion.button
            variants={tileVars}
            whileHover={{y: -4, scale: 1.02}}
            whileTap={{scale: 0.96}}
            type="button"
            onClick={() => onOpenGame('pickaxe')}
            aria-label="Кирка"
            className="btn-shimmer group relative aspect-[3/4] rounded-[22px] sm:rounded-3xl overflow-hidden bg-[#2b7499] cursor-pointer ring-1 ring-white/20 shadow-lg"
          >
            <img
              src="/assets/aistudio/1000083072_c10beaa6.webp"
              alt="Кирка"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover transition-transform duration-300 ${
                isDisabled('pickaxe') ? 'grayscale-[0.7] blur-[1px]' : 'group-hover:scale-105'
              }`}
            />
            {isDisabled('pickaxe') && <MaintenanceOverlay />}
          </motion.button>

          {/* 7. Розыгрыши (burgundy-wine style matching Screenshot 4) */}
          <motion.button
            variants={tileVars}
            whileHover={{y: -4, scale: 1.02}}
            whileTap={{scale: 0.96}}
            type="button"
            onClick={() => setModal('giveaways')}
            className="btn-shimmer group relative aspect-[3/4] rounded-[22px] sm:rounded-3xl overflow-hidden bg-gradient-to-b from-[#7a313e] via-[#511a26] to-[#270b13] p-2.5 sm:p-3.5 flex flex-col items-center justify-end text-center cursor-pointer ring-1 ring-white/20 shadow-lg"
          >
            <div className="absolute -right-6 top-6 w-20 h-20 rounded-full bg-amber-500/20 blur-xl pointer-events-none" />
            <div className="absolute top-[16%] left-1/2 -translate-x-1/2 w-[56%] aspect-square flex items-center justify-center transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
              <Gift className="w-11 h-11 sm:w-14 sm:h-14 text-[#18191d] fill-[#2a2c34] stroke-white/75 drop-shadow-[0_10px_14px_rgba(0,0,0,0.65)]" strokeWidth={1.6} />
            </div>
            <span className="relative z-10 inline-flex items-center px-2.5 py-0.5 mb-1.5 rounded-full bg-black/55 border border-white/15 text-[10px] font-bold text-slate-200 tabular-nums">
              {activeGiveaways.length} активных
            </span>
            <span className="relative z-10 text-[13px] sm:text-base font-extrabold text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.55)] tracking-tight leading-tight">
              Розыгрыши
            </span>
          </motion.button>

          {/* 8. Дорога подарков */}
          <motion.button
            variants={tileVars}
            whileHover={{y: -4, scale: 1.02}}
            whileTap={{scale: 0.96}}
            type="button"
            onClick={() => onOpenGame('chance')}
            aria-label="Дорога подарков"
            className="btn-shimmer group relative aspect-[3/4] rounded-[22px] sm:rounded-3xl overflow-hidden bg-[#5dc2ee] cursor-pointer ring-1 ring-white/30 shadow-lg"
          >
            <img
              src="/assets/aistudio/1000083090_3d152932.webp"
              alt="Дорога подарков"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover transition-transform duration-300 ${
                isDisabled('chance') ? 'grayscale-[0.7] blur-[1px]' : 'group-hover:scale-105'
              }`}
            />
            {isDisabled('chance') && <MaintenanceOverlay />}
          </motion.button>

          {/* 9. Мины */}
          <motion.button
            variants={tileVars}
            whileHover={{y: -4, scale: 1.02}}
            whileTap={{scale: 0.96}}
            type="button"
            onClick={() => onOpenGame('slots')}
            aria-label="Мины"
            className="btn-shimmer group relative aspect-[3/4] rounded-[22px] sm:rounded-3xl overflow-hidden bg-[#21b36b] cursor-pointer ring-1 ring-white/25 shadow-lg"
          >
            <img
              src="/assets/aistudio/1000083080_41db1922.webp"
              alt="Мины"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover transition-transform duration-300 ${
                isDisabled('slots') ? 'grayscale-[0.7] blur-[1px]' : 'group-hover:scale-105'
              }`}
            />
            {isDisabled('slots') && <MaintenanceOverlay />}
          </motion.button>
        </motion.div>
      </section>

      {/* Rank Progress & Quick Support Strip below the 3x3 Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => onNavigateTab('profile')}
          className="w-full rounded-2xl bg-[#101618] border border-white/[0.07] hover:border-white/[0.15] p-3.5 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-extrabold inline-flex items-center gap-1 shrink-0 ${rank.badgeCls}`}>
                <Crown className="w-3 h-3" />
                {rank.label}
              </span>
              <span className="text-xs text-[#8b9a9e] truncate">
                Рейкбек <strong className="text-[#19f0a4]">{rank.rakebackPct}%</strong>
              </span>
            </div>
            <span className="text-[11px] font-mono-num text-[#cbd5e1] shrink-0">
              {nextRank ? `${formatStars(xp)} / ${formatStars(nextRank.minXp)} XP` : 'MAX'}
            </span>
          </div>
          <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${xpProgress}%`,
                background: `linear-gradient(90deg, ${rank.accentHex}, #19f0a4)`,
              }}
            />
          </div>
        </button>

        <motion.button
          type="button"
          whileHover={{y: -1}}
          whileTap={{scale: 0.985}}
          onClick={() => onNavigateTab('support')}
          className="btn-shimmer w-full rounded-2xl overflow-hidden bg-gradient-to-r from-[#233f9e] via-[#4338ca] to-[#5b21b6] border border-indigo-300/20 px-3.5 py-3 text-left flex items-center justify-between gap-2.5 cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 text-white flex items-center justify-center shrink-0">
              <LifeBuoy className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-extrabold text-white truncate">
                Поддержка 24/7
              </p>
              <p className="text-[11px] text-indigo-100/85 truncate">
                Тикеты и пополнение
              </p>
            </div>
          </div>
          <span className="h-7 px-3 rounded-full bg-white text-[#3730a3] text-[11px] font-extrabold flex items-center shrink-0">
            Открыть →
          </span>
        </motion.button>
      </div>

      {/* Neutral bottom caption for direct admin top-up */}
      <p className="text-center text-[11px] text-[#6f7e82] pt-0.5 pb-2 leading-relaxed">
        Также вы можете пополнить баланс напрямую через администратора в разделе{' '}
        <button
          type="button"
          onClick={() => onNavigateTab('support')}
          className="text-[#8b9a9e] hover:text-white underline underline-offset-2 cursor-pointer"
        >
          Поддержка
        </button>
        .
      </p>

      {modal === 'calendar' && (
        <ModalShell title="Календарь сезона" onClose={() => setModal(null)}>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {CALENDAR_REWARDS.map((item) => {
              const claimed = claimedCalendarDays.includes(item.day);
              return (
                <motion.button
                  key={item.day}
                  type="button"
                  whileTap={{scale: 0.95}}
                  disabled={claimed}
                  onClick={() => onClaimCalendarDay(item.day, item.reward)}
                  className={`rounded-2xl p-3.5 border text-left transition-all cursor-pointer disabled:cursor-default ${
                    claimed
                      ? 'bg-[#19f0a4]/10 border-[#19f0a4]/30'
                      : 'bg-[#172023] hover:bg-[#222c30] border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#8b9a9e]">День {item.day}</span>
                    {claimed && <Check className="w-4 h-4 text-[#19f0a4]" />}
                  </div>
                  <p className="text-base font-extrabold text-white tabular-nums mt-1.5 flex items-center gap-1">
                    <StarGlyph className="w-4 h-4 text-[#f5b935]" />
                    +{item.reward}
                  </p>
                </motion.button>
              );
            })}
          </div>
        </ModalShell>
      )}

      {modal === 'recap' && (
        <ModalShell title="Ваша статистика Vortex" onClose={() => setModal(null)}>
          <div className="grid grid-cols-2 gap-2.5 text-center">
            <div className="rounded-2xl bg-[#172023] p-3.5">
              <p className="text-xl font-extrabold text-[#19f0a4] tabular-nums">{formatStars(totalTurnover)}</p>
              <p className="text-xs text-[#8b9a9e] mt-1">Оборот Stars</p>
            </div>
            <div className="rounded-2xl bg-[#172023] p-3.5">
              <p className="text-xl font-extrabold text-[#f5b935] tabular-nums">{formatStars(bestWin)}</p>
              <p className="text-xs text-[#8b9a9e] mt-1">Лучший занос</p>
            </div>
            <div className="rounded-2xl bg-[#172023] p-3.5">
              <p className="text-xl font-extrabold text-white tabular-nums">{winsCount}</p>
              <p className="text-xs text-[#8b9a9e] mt-1">Побед</p>
            </div>
            <div className="rounded-2xl bg-[#172023] p-3.5">
              <p className="text-xl font-extrabold text-white tabular-nums">{daysWithUs}</p>
              <p className="text-xs text-[#8b9a9e] mt-1">Дней с нами</p>
            </div>
          </div>
        </ModalShell>
      )}

      {modal === 'giveaways' && (
        <ModalShell title="Розыгрыши Stars" onClose={() => setModal(null)}>
          <div className="space-y-4">
            <div className="space-y-2.5 max-h-[42vh] overflow-y-auto pr-0.5">
              {giveaways.length === 0 ? (
                <p className="text-sm text-[#8b9a9e] text-center py-6">
                  Активных розыгрышей пока нет — создайте первый ниже.
                </p>
              ) : (
                giveaways.map((gw) => {
                  const joined = joinedGiveawayIds.includes(gw.id);
                  const remaining = gw.endsAt - now;
                  return (
                    <div
                      key={gw.id}
                      className="rounded-2xl bg-[#161e21] border border-white/[0.08] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-white truncate">{gw.title}</p>
                          <p className="text-[11px] text-[#8b9a9e] mt-0.5 flex items-center gap-2 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              {gw.participants}
                            </span>
                            <span>·</span>
                            <span>
                              {gw.status === 'active'
                                ? `Осталось ${formatCountdown(remaining)}`
                                : 'Завершён'}
                            </span>
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-xs font-extrabold text-[#f5b935] tabular-nums inline-flex items-center gap-1 shrink-0">
                          <StarGlyph className="w-3 h-3" />
                          {formatStars(gw.prizeStars)}
                        </span>
                      </div>
                      {gw.requiredChannels && gw.requiredChannels.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <p className="text-[11px] font-semibold text-[#b5c2c5]">
                            Обязательная подписка:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {gw.requiredChannels.map((ch) => {
                              const done = (confirmedChannels[gw.id] || []).includes(ch.id);
                              return (
                                <a
                                  key={ch.id}
                                  href={ch.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => {
                                    setConfirmedChannels((prev) => ({
                                      ...prev,
                                      [gw.id]: Array.from(new Set([...(prev[gw.id] || []), ch.id])),
                                    }));
                                  }}
                                  className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                                    done
                                      ? 'bg-[#19f0a4]/15 border-[#19f0a4]/35 text-[#19f0a4]'
                                      : 'bg-sky-500/15 border-sky-400/35 text-sky-200 hover:bg-sky-500/25'
                                  }`}
                                >
                                  <span>{done ? '✓' : '↗'}</span>
                                  <span>{ch.title || ch.chatId}</span>
                                </a>
                              );
                            })}
                          </div>
                        </div>
                      )}
                      {gw.status === 'active' && (
                        <button
                          type="button"
                          disabled={joined}
                          onClick={() => onJoinGiveaway(gw.id, confirmedChannels[gw.id] || [])}
                          className={`w-full h-9 rounded-xl text-xs font-extrabold transition-colors cursor-pointer disabled:cursor-default ${
                            joined
                              ? 'bg-[#19f0a4]/15 border border-[#19f0a4]/35 text-[#19f0a4]'
                              : 'emerald-cta'
                          }`}
                        >
                          {joined ? 'Вы участвуете ✓' : 'Проверить подписку и участвовать'}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (onCreateGiveaway(gwTitle, Number(gwPrize) || 50)) {
                  setGwTitle('');
                  setGwPrize('50');
                }
              }}
              className="border-t border-white/[0.08] pt-3.5 space-y-2.5"
            >
              <p className="text-xs font-bold text-white">Запустить свой розыгрыш</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={gwTitle}
                  onChange={(e) => setGwTitle(e.target.value)}
                  placeholder="Название"
                  className="sm:col-span-2 h-10 rounded-xl bg-[#0e1315] border border-white/[0.08] px-3 text-xs text-white focus:outline-none focus:border-[#19f0a4]/50"
                />
                <input
                  type="number"
                  min={50}
                  value={gwPrize}
                  onChange={(e) => setGwPrize(e.target.value)}
                  placeholder="Приз ★"
                  className="h-10 rounded-xl bg-[#0e1315] border border-white/[0.08] px-3 text-xs font-bold text-[#f5b935] tabular-nums focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-gradient-to-r from-[#f6be3c] to-[#f1a429] text-[#281700] text-xs font-extrabold cursor-pointer"
              >
                Создать розыгрыш
              </button>
            </form>
          </div>
        </ModalShell>
      )}
    </div>
  );
}

function MaintenanceOverlay() {
  return (
    <div className="absolute inset-0 z-20 bg-black/60 backdrop-blur-[2px] flex flex-col items-center justify-center gap-1.5 text-center p-2">
      <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/12 border border-white/25 flex items-center justify-center text-amber-300">
        <Lock className="w-4 h-4" />
      </span>
      <span className="text-[11px] sm:text-xs font-extrabold text-white leading-tight">
        Техработы
      </span>
    </div>
  );
}

