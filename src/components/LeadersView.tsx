import {motion} from 'framer-motion';
import {useEffect, useMemo, useState} from 'react';
import {Info, RefreshCw, Trophy, UserPlus} from 'lucide-react';
import {ROLE_META} from '../data/catalog';
import {formatStars} from '../store/useGameStore';
import type {ManagedPlayer} from '../types/app';
import {StarGlyph} from './GiftIcon';

interface LeadersViewProps {
  players: ManagedPlayer[];
  userHandle?: string;
  onPlayNow: () => void;
}

function SnowCap({accentColor}: {accentColor: string}) {
  return (
    <svg
      viewBox="0 0 180 28"
      preserveAspectRatio="none"
      className="w-full h-6 sm:h-7 block shrink-0 drop-shadow-[0_4px_6px_rgba(0,0,0,0.35)]"
      aria-hidden="true"
    >
      <path
        d="M0 12 Q0 2 14 2 L166 2 Q180 2 180 12 L180 17 C168 23 158 14 146 19 C134 25 126 15 112 20 C98 25 90 14 74 20 C60 25 50 15 36 20 C22 25 12 15 0 19 Z"
        fill="#f1f6fa"
      />
      <path
        d="M4 15 C18 19 30 13 44 17 C58 21 70 13 86 17 C102 21 114 13 130 17 C146 21 162 14 176 16 L176 21 C160 24 148 16 132 21 C116 26 102 16 86 21 C70 26 58 16 44 21 C28 26 16 17 4 20 Z"
        fill={accentColor}
        opacity="0.35"
      />
    </svg>
  );
}

export function LeadersView({players, userHandle, onPlayNow}: LeadersViewProps) {
  const [mode, setMode] = useState<'general' | 'pvp'>('general');
  const [showInfo, setShowInfo] = useState(false);
  const [serverLeaders, setServerLeaders] = useState<ManagedPlayer[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const resp = await fetch('/api/leaderboard', {cache: 'no-store'});
        if (!resp.ok) return;
        const data = (await resp.json()) as {players?: Array<Partial<ManagedPlayer>>};
        if (cancelled || !Array.isArray(data.players)) return;
        const mapped: ManagedPlayer[] = data.players.map((p) => ({
          id: p.id || `pl-${p.handle}`,
          name: p.name || 'Игрок',
          handle: p.handle || '@player',
          photoUrl: p.photoUrl,
          avatarColor: p.avatarColor || 'from-[#19f0a4] to-teal-800',
          balance: 0,
          totalTurnover: Number(p.totalTurnover) || 0,
          pvpTurnover: Number(p.pvpTurnover) || 0,
          winsCount: Number(p.winsCount) || 0,
          bestWin: Number(p.bestWin) || 0,
          role: p.role || 'player',
          banned: false,
          withdrawFrozen: false,
          note: '',
          joinedAt: Date.now(),
          lastActiveAt: Date.now(),
          isCurrentUser: Boolean(
            userHandle && p.handle && p.handle.toLowerCase() === userHandle.toLowerCase()
          ),
        }));
        setServerLeaders(mapped);
      } catch {
        // ignore transient error
      }
    };
    void load();
    const iv = window.setInterval(() => void load(), 10000);
    return () => {
      cancelled = true;
      window.clearInterval(iv);
    };
  }, [userHandle]);

  const ranked = useMemo(() => {
    const byHandle = new Map<string, ManagedPlayer>();
    for (const p of [...players, ...serverLeaders]) {
      if (p.banned) continue;
      const key = p.handle.toLowerCase();
      const prev = byHandle.get(key);
      if (!prev) {
        byHandle.set(key, p);
      } else {
        byHandle.set(key, {
          ...prev,
          photoUrl: prev.photoUrl || p.photoUrl,
          totalTurnover: Math.max(prev.totalTurnover, p.totalTurnover),
          pvpTurnover: Math.max(prev.pvpTurnover, p.pvpTurnover),
          winsCount: Math.max(prev.winsCount, p.winsCount),
          bestWin: Math.max(prev.bestWin, p.bestWin),
          isCurrentUser: Boolean(prev.isCurrentUser || p.isCurrentUser),
        });
      }
    }
    const scoreOf = (p: ManagedPlayer) => (mode === 'general' ? p.totalTurnover : p.pvpTurnover);
    return [...byHandle.values()]
      .filter((p) => scoreOf(p) > 0)
      .sort((a, b) => scoreOf(b) - scoreOf(a));
  }, [players, serverLeaders, mode]);

  const first = ranked[0] || null;
  const second = ranked[1] || null;
  const third = ranked[2] || null;

  const getScore = (p: ManagedPlayer) => (mode === 'general' ? p.totalTurnover : p.pvpTurnover);
  const initials = (name: string) => name.slice(0, 2).toUpperCase();
  const meIdx = ranked.findIndex((p) => p.isCurrentUser);
  const mePlayer = players.find((p) => p.isCurrentUser) || (meIdx >= 0 ? ranked[meIdx] : null);
  const daysLeftInCycle = Math.max(1, 7 - ((new Date().getDay() + 6) % 7));

  const renderPodiumSlot = (
    player: ManagedPlayer | null,
    place: 1 | 2 | 3,
    heightCls: string,
    gradCls: string,
    snowTint: string,
    numCls: string
  ) => (
    <motion.div
      initial={{opacity: 0, y: 26}}
      animate={{opacity: 1, y: 0}}
      transition={{type: 'spring', stiffness: 260, damping: 24, delay: place === 1 ? 0.04 : place === 2 ? 0.12 : 0.2}}
      className="flex flex-col items-center relative"
    >
      {place === 1 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 w-36 h-36 rounded-full bg-amber-400/20 blur-2xl"
        />
      )}

      {player ? (
        <>
          <div className="relative mb-1.5 z-10">
            {player.photoUrl ? (
              <img
                src={player.photoUrl}
                alt={player.name}
                referrerPolicy="no-referrer"
                className={`${
                  place === 1 ? 'w-18 h-18 sm:w-22 sm:h-22' : 'w-15 h-15 sm:w-18 sm:h-18'
                } rounded-full object-cover border-2 ${
                  place === 1
                    ? 'border-amber-300 shadow-[0_0_26px_rgba(245,185,53,0.35)]'
                    : place === 2
                    ? 'border-slate-200'
                    : 'border-orange-400'
                }`}
              />
            ) : (
              <div
                className={`${
                  place === 1 ? 'w-18 h-18 sm:w-22 sm:h-22 text-xl' : 'w-15 h-15 sm:w-18 sm:h-18 text-lg'
                } rounded-full bg-gradient-to-br ${player.avatarColor} border-2 ${
                  place === 1
                    ? 'border-amber-300 shadow-[0_0_26px_rgba(245,185,53,0.35)]'
                    : place === 2
                    ? 'border-slate-200'
                    : 'border-orange-400'
                } flex items-center justify-center font-extrabold text-white`}
              >
                {initials(player.name)}
              </div>
            )}
          </div>
          <p
            className={`text-xs sm:text-sm font-extrabold truncate max-w-full px-1 ${
              place === 1 ? 'text-white' : place === 2 ? 'text-amber-200' : 'text-slate-100'
            }`}
          >
            {player.isCurrentUser ? `${player.name} (Вы)` : player.name}
          </p>
          <p className="text-[11px] sm:text-xs font-extrabold tabular-nums text-white/90 flex items-center gap-0.5 mb-2">
            <span>{formatStars(getScore(player))}</span>
            <StarGlyph className="w-3 h-3 text-[#f5b935]" />
          </p>
        </>
      ) : (
        <>
          <div
            className={`${
              place === 1 ? 'w-18 h-18 sm:w-22 sm:h-22' : 'w-15 h-15 sm:w-18 sm:h-18'
            } rounded-full bg-white/[0.04] border border-dashed border-white/20 flex items-center justify-center text-[#6f7e82] mb-1.5`}
          >
            <UserPlus className="w-5 h-5" />
          </div>
          <p className="text-xs font-semibold text-[#6f7e82]">Свободно</p>
          <p className="text-[11px] text-[#566368] mb-2">0 ★</p>
        </>
      )}

      {/* Snow-capped 3D Pedestal */}
      <div className={`w-full ${heightCls} rounded-t-2xl overflow-hidden bg-gradient-to-b ${gradCls} flex flex-col items-center`}>
        <SnowCap accentColor={snowTint} />
        <div className="flex-1 flex items-center justify-center pb-3">
          <span className={`font-display ${place === 1 ? 'text-5xl' : 'text-4xl'} font-black ${numCls}`}>
            {place}
          </span>
        </div>
      </div>
    </motion.div>
  );

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      {/* Top Pill Toggle + Info Icon matching Screenshot 3 */}
      <div className="flex items-center justify-center relative">
        <div className="inline-flex items-center p-1 rounded-full bg-[#131a1d] border border-white/[0.08]">
          {(
            [
              {id: 'general', label: 'Общий'},
              {id: 'pvp', label: 'PVP'},
            ] as const
          ).map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`relative h-9 px-6 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  active ? 'text-white' : 'text-[#8b9a9e] hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="leadersModePill"
                    transition={{type: 'spring', stiffness: 420, damping: 32}}
                    className="absolute inset-0 rounded-full bg-white/15"
                  />
                )}
                <span className="relative z-10 whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowInfo((v) => !v)}
          className="absolute right-0 w-9 h-9 rounded-full bg-white/[0.07] hover:bg-white/[0.12] flex items-center justify-center text-[#8b9a9e] hover:text-white cursor-pointer"
          aria-label="Как работает рейтинг оборота"
        >
          <Info className="w-4 h-4" />
        </button>
      </div>

      {showInfo && (
        <motion.div
          initial={{opacity: 0, y: -6}}
          animate={{opacity: 1, y: 0}}
          className="rounded-2xl bg-[#101618] border border-white/[0.08] p-3.5 text-xs text-[#b5c2c5] leading-relaxed"
        >
          Рейтинг полностью честный: здесь отображаются только реальные аккаунты из системы и их фактический оборот ставок в Stars. Каждая ставка в играх и кейсах автоматически засчитывается в оборот.
        </motion.div>
      )}

      {/* Snow-capped Podium */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end pt-4 px-1">
        {renderPodiumSlot(
          second,
          2,
          'h-36 sm:h-40',
          'from-[#30383c] via-[#171b1e] to-[#0a0d0f]',
          '#94a3b8',
          'text-slate-200/90'
        )}
        {renderPodiumSlot(
          first,
          1,
          'h-46 sm:h-52',
          'from-[#eab308] via-[#785c12] to-[#0f0d09]',
          '#eab308',
          'text-[#facc15]'
        )}
        {renderPodiumSlot(
          third,
          3,
          'h-30 sm:h-34',
          'from-[#eb6e46] via-[#6e2f1c] to-[#0f0a08]',
          '#ea580c',
          'text-[#fb923c]'
        )}
      </div>

      {/* Refresh notice matching Screenshot 3 */}
      <div className="flex items-center justify-center gap-1.5 text-xs text-[#8b9a9e]">
        <RefreshCw className="w-3.5 h-3.5" />
        <span>
          Рейтинг обновится через <strong className="text-white">{daysLeftInCycle} дней</strong>
        </span>
      </div>

      {/* Highlighted Current User Row ("Вы") matching Screenshot 3 */}
      {mePlayer && (
        <div className="rounded-2xl bg-[#11191d] border border-white/[0.08] px-3.5 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xs font-extrabold text-[#19f0a4] flex items-center gap-1 tabular-nums min-w-[44px]">
              <Trophy className="w-3.5 h-3.5 shrink-0" />
              {meIdx >= 0 ? meIdx + 1 : '—'}
            </span>
            {mePlayer.photoUrl ? (
              <img
                src={mePlayer.photoUrl}
                alt={mePlayer.name}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover shrink-0 border border-white/15"
              />
            ) : (
              <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${mePlayer.avatarColor} flex items-center justify-center text-[11px] font-extrabold text-white shrink-0`}>
                {initials(mePlayer.name)}
              </div>
            )}
            <span className="text-sm font-extrabold text-white truncate">Вы</span>
          </div>
          <span className="text-sm font-extrabold text-white tabular-nums flex items-center gap-1 shrink-0">
            <StarGlyph className="w-3.5 h-3.5 text-slate-300" />
            {formatStars(getScore(mePlayer))}
          </span>
        </div>
      )}

      {/* Real Players Table or Empty CTA */}
      {ranked.length === 0 ? (
        <motion.div
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          className="rounded-3xl bg-[#101618] border border-white/[0.07] p-6 text-center space-y-3"
        >
          <p className="text-base font-extrabold text-white">
            {mode === 'pvp' ? 'В PVP пока нет оборота' : 'Таблица оборота пока пуста'}
          </p>
          <p className="text-xs text-[#8b9a9e] max-w-sm mx-auto">
            Сделайте первую ставку, чтобы занять #1 место в реальном рейтинге по обороту.
          </p>
          <button
            type="button"
            onClick={onPlayNow}
            className="btn-shimmer h-11 px-6 rounded-2xl emerald-cta text-sm font-extrabold cursor-pointer"
          >
            Перейти к играм
          </button>
        </motion.div>
      ) : (
        <div className="rounded-3xl bg-[#0e1316] border border-white/[0.06] divide-y divide-white/[0.05] overflow-hidden">
          {ranked.map((item, idx) => {
            const nameTint =
              idx === 0
                ? 'text-amber-300'
                : idx === 1
                ? 'text-cyan-300'
                : idx === 2
                ? 'text-orange-300'
                : idx < 5
                ? 'text-sky-300'
                : 'text-white';
            return (
              <motion.div
                key={item.id}
                initial={{opacity: 0, x: -8}}
                animate={{opacity: 1, x: 0}}
                transition={{delay: Math.min(idx, 12) * 0.03}}
                className="px-3.5 py-3 flex items-center justify-between gap-3 hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-xs font-bold text-[#6f7e82] min-w-[44px] tabular-nums flex items-center gap-1">
                    <Trophy className="w-3 h-3 opacity-60" />
                    {idx + 1}
                  </span>
                  {item.photoUrl ? (
                    <img
                      src={item.photoUrl}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full object-cover shrink-0 border border-white/10"
                    />
                  ) : (
                    <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${item.avatarColor} flex items-center justify-center text-[11px] font-extrabold text-white shrink-0`}>
                      {initials(item.name)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className={`text-sm font-bold truncate ${nameTint}`}>
                      {item.name} {item.isCurrentUser ? <span className="text-[#19f0a4]">(Вы)</span> : null}
                    </p>
                    <p className="text-[11px] text-[#6f7e82] truncate">
                      {item.handle} · {ROLE_META[item.role].label}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-extrabold text-white tabular-nums flex items-center gap-1 shrink-0">
                  <StarGlyph className="w-3.5 h-3.5 text-[#f5b935]" />
                  {formatStars(getScore(item))}
                </span>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
