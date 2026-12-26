import {useEffect, useState} from 'react';
import {ChevronRight, Crown, LifeBuoy, Lock, Megaphone, Trophy, Users, X} from 'lucide-react';
import {BANNER_THEMES, getNextRank, getRankForXp} from '../data/catalog';
import {formatStars} from '../store/useGameStore';
import type {BroadcastItem, GameId, Giveaway, LiveDropItem, MainTab, PromoBanner} from '../types/app';
import {GiftIcon, StarGlyph} from './GiftIcon';
import {LiveDropsStrip} from './LiveDropsStrip';
import {ModalShell} from './Modals';

interface HomeViewProps {
  banners: PromoBanner[];
  liveDrops: LiveDropItem[];
  disabledGames: GameId[];
  giveaways: Giveaway[];
  joinedGiveawayIds: string[];
  xp: number;
  bestWin: number;
  winsCount: number;
  totalTurnover: number;
  daysWithUs: number;
  onOpenGame: (game: GameId) => void;
  onNavigateTab: (tab: MainTab) => void;
  onOpenCase: (caseId: string) => void;
  onJoinGiveaway: (id: string) => void;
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

export function HomeView({
  banners,
  liveDrops,
  disabledGames,
  giveaways,
  joinedGiveawayIds,
  xp,
  bestWin,
  winsCount,
  totalTurnover,
  daysWithUs,
  onOpenGame,
  onNavigateTab,
  onOpenCase,
  onJoinGiveaway,
  onCreateGiveaway,
}: HomeViewProps) {
  const [now, setNow] = useState(Date.now());
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [serverBanners, setServerBanners] = useState<PromoBanner[]>([]);
  const [broadcasts, setBroadcasts] = useState<BroadcastItem[]>([]);
  const [dismissedBroadcastIds, setDismissedBroadcastIds] = useState<string[]>([]);
  const [modal, setModal] = useState<'recap' | 'giveaways' | null>(null);
  const [gwTitle, setGwTitle] = useState('');
  const [gwPrize, setGwPrize] = useState('50');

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
  const mergedBanners = [
    ...serverBanners,
    ...banners.filter((b) => !serverBanners.some((sb) => sb.id === b.id)),
  ];
  const activeBanners = mergedBanners.filter((b) => b.active && !dismissedIds.includes(b.id));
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
      {/* 1. Live Drops Ticker */}
      <LiveDropsStrip
        drops={liveDrops}
        onClickItem={(d) => (d.source === 'case' ? onNavigateTab('cases') : onOpenGame('crash'))}
      />

      {/* Latest Admin Broadcast Announcement */}
      {latestBroadcast && (
        <div className="relative rounded-2xl overflow-hidden bg-[#13171d] border border-[#16d88e]/30 p-3.5 pr-10 space-y-2">
          <div className="flex items-start gap-3">
            <span className="w-8 h-8 rounded-lg bg-[#16d88e]/14 text-[#16d88e] flex items-center justify-center shrink-0 mt-0.5">
              <Megaphone className="w-4 h-4" />
            </span>
            <div className="min-w-0 space-y-1 flex-1">
              {latestBroadcast.title && (
                <p className="text-sm font-bold text-white">{latestBroadcast.title}</p>
              )}
              <p className="text-xs text-[#c3cbd7] whitespace-pre-wrap leading-relaxed">
                {latestBroadcast.text}
              </p>
              {latestBroadcast.imageUrl && (
                <img
                  src={latestBroadcast.imageUrl}
                  alt={latestBroadcast.title || 'Объявление'}
                  referrerPolicy="no-referrer"
                  className="mt-2 w-full max-h-56 object-cover rounded-xl border border-white/[0.08]"
                />
              )}
              {latestBroadcast.buttonText && latestBroadcast.buttonUrl && (
                <a
                  href={latestBroadcast.buttonUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center h-8 px-3.5 mt-1.5 rounded-lg emerald-cta text-xs font-extrabold"
                >
                  {latestBroadcast.buttonText}
                </a>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDismissedBroadcastIds((prev) => [...prev, latestBroadcast.id])}
            className="absolute top-2.5 right-2.5 w-7 h-7 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-[#8b95a5] hover:text-white cursor-pointer"
            aria-label="Скрыть объявление"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Dynamic Owner-Created Promo Banners */}
      {activeBanners.map((bn) => {
        const theme = BANNER_THEMES[bn.theme] || BANNER_THEMES.emerald;
        return (
          <div
            key={bn.id}
            className={`relative rounded-2xl overflow-hidden bg-[#13171d] border ${theme.border} p-4 flex items-center justify-between gap-3`}
          >
            {bn.imageUrl && (
              <>
                <img
                  src={bn.imageUrl}
                  alt={bn.title}
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0b0d11]/90 via-[#0b0d11]/68 to-[#0b0d11]/35" />
              </>
            )}

            <div className="relative z-10 flex items-center gap-3 min-w-0">
              <div className="min-w-0">
                <p className={`text-sm sm:text-base font-extrabold truncate ${theme.accent}`}>
                  {bn.title}
                </p>
                <p className="text-xs text-[#c3cbd7] mt-0.5 truncate">
                  {bn.subtitle || `До финала · ${formatCountdown(newYearTarget - now)}`}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-2.5">
                  <button
                    type="button"
                    onClick={() => triggerBannerTarget(bn.target)}
                    className="h-8 px-3.5 rounded-lg emerald-cta text-xs font-extrabold cursor-pointer"
                  >
                    {bn.ctaLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => setModal('recap')}
                    className="h-8 px-3 rounded-lg bg-[#1d242e]/90 hover:bg-[#27303d] border border-white/[0.1] text-xs font-semibold text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5 text-[#f5b935]" />
                    <span>Моя статистика</span>
                  </button>
                </div>
              </div>
            </div>

            {!bn.imageUrl && (
              <div className="hidden sm:block shrink-0">
                <GiftIcon name="snowGlobe" className="w-16 h-16" />
              </div>
            )}

            <button
              type="button"
              onClick={() => setDismissedIds((prev) => [...prev, bn.id])}
              className="absolute top-2.5 right-2.5 z-10 w-7 h-7 rounded-lg bg-black/45 hover:bg-black/65 flex items-center justify-center text-white/75 hover:text-white cursor-pointer"
              aria-label="Скрыть баннер"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}

      {/* Rank Progress Strip (Bronze 1 -> Diamond 3) */}
      <button
        type="button"
        onClick={() => onNavigateTab('profile')}
        className="w-full rounded-2xl bg-[#13171d] border border-white/[0.08] hover:border-white/[0.14] px-4 py-3 text-left transition-colors cursor-pointer"
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`px-2 py-0.5 rounded-md border text-[11px] font-bold inline-flex items-center gap-1 shrink-0 ${rank.badgeCls}`}>
              <Crown className="w-3 h-3" />
              {rank.label}
            </span>
            <span className="text-xs text-[#8b95a5] truncate">
              Рейкбек <strong className="text-[#16d88e]">{rank.rakebackPct}%</strong>
              {rank.vipSupport ? ' · VIP-поддержка' : ' · Ваучеры открыты'}
            </span>
          </div>
          <span className="text-[11px] font-mono-num text-[#c3cbd7] shrink-0">
            {nextRank ? `${formatStars(xp)} / ${formatStars(nextRank.minXp)} XP` : 'MAX'}
          </span>
        </div>
        <div className="h-1.5 rounded-sm bg-white/[0.07] overflow-hidden">
          <div
            className="h-full rounded-sm transition-all duration-500"
            style={{
              width: `${xpProgress}%`,
              backgroundColor: rank.accentHex || '#16d88e',
            }}
          />
        </div>
      </button>

      {/* Game Library Grid */}
      <section aria-label="Игровые режимы">
        <div className="flex items-center justify-between mb-2 px-0.5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#8b95a5]">Режимы игры</h2>
          <span className="text-xs text-[#8b95a5] tabular-nums">
            Оборот: <strong className="text-white">{formatStars(totalTurnover)} ★</strong>
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {/* 1. Апгрейдер */}
          <button
            type="button"
            onClick={() => onOpenGame('upgrader')}
            aria-label="Апгрейдер"
            className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#161b22] border border-white/[0.1] hover:border-white/[0.22] active:scale-[0.98] transition-all cursor-pointer"
          >
            <img
              src="/assets/aistudio/1000083077_3baeac6c.webp"
              alt="Апгрейдер"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${
                isDisabled('upgrader') ? 'grayscale-[0.7] blur-[1px]' : ''
              }`}
            />
            {isDisabled('upgrader') && <MaintenanceOverlay />}
          </button>

          {/* 2. UFC */}
          <button
            type="button"
            onClick={() => onOpenGame('ufc')}
            aria-label="UFC"
            className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#161b22] border border-white/[0.1] hover:border-white/[0.22] active:scale-[0.98] transition-all cursor-pointer"
          >
            <img
              src="/assets/aistudio/1000083078_336b805b.webp"
              alt="UFC"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${
                isDisabled('ufc') ? 'grayscale-[0.7] blur-[1px]' : ''
              }`}
            />
            {isDisabled('ufc') && <MaintenanceOverlay />}
          </button>

          {/* 3. PVP */}
          <button
            type="button"
            onClick={() => onOpenGame('pvp')}
            aria-label="PVP"
            className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#161b22] border border-white/[0.1] hover:border-white/[0.22] active:scale-[0.98] transition-all cursor-pointer"
          >
            <img
              src="/assets/aistudio/1000083079_8ee90eb7.webp"
              alt="PVP"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${
                isDisabled('pvp') ? 'grayscale-[0.7] blur-[1px]' : ''
              }`}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-[43.4%] -translate-x-1/2 -translate-y-1/2 w-[21%] aspect-square rounded-full bg-[#091c15] border-[1.5px] border-[#34d399]/70 flex items-center justify-center"
            >
              <span className="font-display font-black italic tracking-tighter text-[#16d88e] text-[10px] sm:text-[13px] md:text-[15px] leading-none">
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
          </button>

          {/* 4. Ракетка (Crash) */}
          <button
            type="button"
            onClick={() => onOpenGame('crash')}
            aria-label="Ракетка"
            className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#161b22] border border-white/[0.1] hover:border-white/[0.22] active:scale-[0.98] transition-all cursor-pointer"
          >
            <img
              src="/assets/aistudio/1000083070_3e3b1827.webp"
              alt="Ракетка"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${
                isDisabled('crash') ? 'grayscale-[0.7] blur-[1px]' : ''
              }`}
            />
            {isDisabled('crash') && <MaintenanceOverlay />}
          </button>

          {/* 5. MineSlot */}
          <button
            type="button"
            onClick={() => onOpenGame('mineslot')}
            aria-label="MineSlot"
            className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#161b22] border border-white/[0.1] hover:border-white/[0.22] active:scale-[0.98] transition-all cursor-pointer"
          >
            <img
              src="/assets/aistudio/1000083071_c673b28d.webp"
              alt="MineSlot"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${
                isDisabled('mineslot') ? 'grayscale-[0.7] blur-[1px]' : ''
              }`}
            />
            {isDisabled('mineslot') && <MaintenanceOverlay />}
          </button>

          {/* 6. Кирка */}
          <button
            type="button"
            onClick={() => onOpenGame('pickaxe')}
            aria-label="Кирка"
            className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#161b22] border border-white/[0.1] hover:border-white/[0.22] active:scale-[0.98] transition-all cursor-pointer"
          >
            <img
              src="/assets/aistudio/1000083072_c10beaa6.webp"
              alt="Кирка"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${
                isDisabled('pickaxe') ? 'grayscale-[0.7] blur-[1px]' : ''
              }`}
            />
            {isDisabled('pickaxe') && <MaintenanceOverlay />}
          </button>

          {/* 7. Розыгрыши — clean sculpted gift-ticket card matching grid proportions */}
          <button
            type="button"
            onClick={() => setModal('giveaways')}
            className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-gradient-to-b from-[#6a1f33] to-[#2c0d17] border border-white/[0.12] hover:border-white/[0.24] active:scale-[0.98] p-2.5 sm:p-3.5 flex flex-col items-center justify-between text-center transition-all cursor-pointer"
          >
            <div className="w-full flex items-center justify-end">
              <span className="text-[10px] font-bold text-amber-200/90 tabular-nums">
                {activeGiveaways.length} активн.
              </span>
            </div>

            <svg
              viewBox="0 0 80 80"
              className="w-[54%] h-[54%] drop-shadow-[0_6px_12px_rgba(0,0,0,0.4)]"
              aria-hidden="true"
            >
              <rect x="14" y="34" width="52" height="34" rx="6" fill="#f5b935" />
              <rect x="11" y="25" width="58" height="12" rx="4" fill="#fbbf24" />
              <rect x="35" y="25" width="10" height="43" fill="#b91c1c" />
              <path
                d="M40 25 C31 12, 18 17, 25 25 Z M40 25 C49 12, 62 17, 55 25 Z"
                fill="#dc2626"
              />
            </svg>

            <span className="text-xs sm:text-base font-extrabold text-white tracking-tight leading-tight">
              Розыгрыши
            </span>
          </button>

          {/* 8. Дорога подарков */}
          <button
            type="button"
            onClick={() => onOpenGame('chance')}
            aria-label="Дорога подарков"
            className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#161b22] border border-white/[0.1] hover:border-white/[0.22] active:scale-[0.98] transition-all cursor-pointer"
          >
            <img
              src="/assets/aistudio/1000083090_3d152932.webp"
              alt="Дорога подарков"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${
                isDisabled('chance') ? 'grayscale-[0.7] blur-[1px]' : ''
              }`}
            />
            {isDisabled('chance') && <MaintenanceOverlay />}
          </button>

          {/* 9. Мины */}
          <button
            type="button"
            onClick={() => onOpenGame('slots')}
            aria-label="Мины"
            className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#161b22] border border-white/[0.1] hover:border-white/[0.22] active:scale-[0.98] transition-all cursor-pointer"
          >
            <img
              src="/assets/aistudio/1000083080_41db1922.webp"
              alt="Мины"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${
                isDisabled('slots') ? 'grayscale-[0.7] blur-[1px]' : ''
              }`}
            />
            {isDisabled('slots') && <MaintenanceOverlay />}
          </button>
        </div>
      </section>

      {/* Clean Dark Utility Row for Support */}
      <button
        type="button"
        onClick={() => onNavigateTab('support')}
        className="w-full rounded-2xl bg-[#13171d] hover:bg-[#191f28] border border-white/[0.08] px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-[#1b222c] border border-white/[0.07] text-[#16d88e] flex items-center justify-center shrink-0">
            <LifeBuoy className="w-4.5 h-4.5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-white leading-tight truncate">
              Поддержка 24/7
            </p>
            <p className="text-xs text-[#8b95a5] mt-0.5 truncate">
              Пополнение через оператора, выводы и вопросы по играм
            </p>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#8b95a5] shrink-0" />
      </button>

      {modal === 'recap' && (
        <ModalShell title="Ваша статистика Vortex Bet" onClose={() => setModal(null)}>
          <div className="grid grid-cols-2 gap-2.5 text-center">
            <div className="rounded-xl bg-[#191f28] border border-white/[0.06] p-3.5">
              <p className="text-xl font-extrabold text-[#16d88e] tabular-nums">{formatStars(totalTurnover)}</p>
              <p className="text-xs text-[#8b95a5] mt-1">Оборот Stars</p>
            </div>
            <div className="rounded-xl bg-[#191f28] border border-white/[0.06] p-3.5">
              <p className="text-xl font-extrabold text-[#f5b935] tabular-nums">{formatStars(bestWin)}</p>
              <p className="text-xs text-[#8b95a5] mt-1">Лучший занос</p>
            </div>
            <div className="rounded-xl bg-[#191f28] border border-white/[0.06] p-3.5">
              <p className="text-xl font-extrabold text-white tabular-nums">{winsCount}</p>
              <p className="text-xs text-[#8b95a5] mt-1">Побед</p>
            </div>
            <div className="rounded-xl bg-[#191f28] border border-white/[0.06] p-3.5">
              <p className="text-xl font-extrabold text-white tabular-nums">{daysWithUs}</p>
              <p className="text-xs text-[#8b95a5] mt-1">Дней с нами</p>
            </div>
          </div>
        </ModalShell>
      )}

      {modal === 'giveaways' && (
        <ModalShell title="Розыгрыши Stars" onClose={() => setModal(null)}>
          <div className="space-y-4">
            <div className="space-y-2.5 max-h-[42vh] overflow-y-auto pr-0.5">
              {giveaways.length === 0 ? (
                <p className="text-sm text-[#8b95a5] text-center py-6">
                  Активных розыгрышей пока нет — создайте первый ниже.
                </p>
              ) : (
                giveaways.map((gw) => {
                  const joined = joinedGiveawayIds.includes(gw.id);
                  const remaining = gw.endsAt - now;
                  return (
                    <div
                      key={gw.id}
                      className="rounded-xl bg-[#191f28] border border-white/[0.08] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white truncate">{gw.title}</p>
                          <p className="text-[11px] text-[#8b95a5] mt-0.5 flex items-center gap-2 tabular-nums">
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
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/12 border border-amber-400/25 text-xs font-extrabold text-[#f5b935] tabular-nums inline-flex items-center gap-1 shrink-0">
                          <StarGlyph className="w-3 h-3" />
                          {formatStars(gw.prizeStars)}
                        </span>
                      </div>
                      {gw.status === 'active' && (
                        <button
                          type="button"
                          disabled={joined}
                          onClick={() => onJoinGiveaway(gw.id)}
                          className={`w-full h-9 rounded-lg text-xs font-extrabold transition-colors cursor-pointer disabled:cursor-default ${
                            joined
                              ? 'bg-[#16d88e]/12 border border-[#16d88e]/30 text-[#16d88e]'
                              : 'emerald-cta'
                          }`}
                        >
                          {joined ? 'Вы участвуете ✓' : 'Участвовать бесплатно'}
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
                  className="sm:col-span-2 h-10 rounded-xl bg-[#0b0d11] border border-white/[0.08] px-3 text-xs text-white focus:outline-none focus:border-[#16d88e]/50"
                />
                <input
                  type="number"
                  min={50}
                  value={gwPrize}
                  onChange={(e) => setGwPrize(e.target.value)}
                  placeholder="Приз ★"
                  className="h-10 rounded-xl bg-[#0b0d11] border border-white/[0.08] px-3 text-xs font-bold text-[#f5b935] tabular-nums focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full h-10 rounded-xl bg-[#f5b935] hover:bg-[#f7c552] text-[#281700] text-xs font-extrabold cursor-pointer"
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
    <div className="absolute inset-0 z-20 bg-black/65 backdrop-blur-[2px] flex flex-col items-center justify-center gap-1.5 text-center p-2">
      <span className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-amber-300">
        <Lock className="w-4 h-4" />
      </span>
      <span className="text-[11px] sm:text-xs font-bold text-white leading-tight">
        Техработы
      </span>
    </div>
  );
}
