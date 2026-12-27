import {motion} from 'framer-motion';
import {useEffect, useMemo, useState} from 'react';
import {Info, Trophy, UserPlus} from 'lucide-react';
import {ROLE_META} from '../data/catalog';
import {formatStars} from '../store/useGameStore';
import type {ManagedPlayer} from '../types/app';
import {StarGlyph} from './GiftIcon';

interface LeadersViewProps {
  players: ManagedPlayer[];
  userHandle?: string;
  onPlayNow: () => void;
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
  const rest = ranked.slice(3);

  const getScore = (p: ManagedPlayer) => (mode === 'general' ? p.totalTurnover : p.pvpTurnover);
  const initials = (name: string) => name.slice(0, 2).toUpperCase();
  const meRank = ranked.findIndex((p) => p.isCurrentUser) + 1;

  const renderPodiumSlot = (
    player: ManagedPlayer | null,
    place: 1 | 2 | 3,
    heightCls: string,
    borderTopCls: string,
    gradCls: string,
    numCls: string
  ) => (
    <motion.div
      initial={{opacity: 0, y: 28}}
      animate={{opacity: 1, y: 0}}
      transition={{type: 'spring', stiffness: 260, damping: 24, delay: place === 1 ? 0.05 : place === 2 ? 0.14 : 0.22}}
      className="flex flex-col items-center"
    >
      {player ? (
        <>
          <div className="relative mb-2">
            <div
              className={`${place === 1 ? 'w-20 h-20 sm:w-24 sm:h-24 text-2xl' : 'w-16 h-16 sm:w-20 sm:h-20 text-xl'} rounded-full bg-gradient-to-br ${player.avatarColor} border-2 ${place === 1 ? 'border-amber-400 shadow-[0_0_28px_rgba(245,185,53,0.28)]' : place === 2 ? 'border-slate-200' : 'border-orange-400'} flex items-center justify-center font-extrabold text-white`}
            >
              {initials(player.name)}
            </div>
          </div>
          <p className="text-xs sm:text-sm font-bold text-white truncate max-w-full">
            {player.isCurrentUser ? `${player.name} (Вы)` : player.name}
          </p>
          <p className={`text-xs font-extrabold tabular-nums flex items-center gap-0.5 mb-2 ${place === 1 ? 'text-[#f5b935]' : place === 2 ? 'text-slate-300' : 'text-orange-300'}`}>
            {formatStars(getScore(player))}
            <StarGlyph className="w-3 h-3" />
          </p>
        </>
      ) : (
        <>
          <div
            className={`${place === 1 ? 'w-20 h-20 sm:w-24 sm:h-24' : 'w-16 h-16 sm:w-20 sm:h-20'} rounded-full bg-white/[0.04] border border-dashed border-white/20 flex items-center justify-center text-[#6f7e82] mb-2`}
          >
            <UserPlus className="w-5 h-5" />
          </div>
          <p className="text-xs font-semibold text-[#6f7e82]">Свободно</p>
          <p className="text-[11px] text-[#566368] mb-2">0 Stars</p>
        </>
      )}

      <div
        className={`w-full ${heightCls} rounded-t-2xl bg-gradient-to-b ${gradCls} border-t-[10px] ${borderTopCls} flex items-start justify-center pt-4`}
      >
        <span className={`font-display ${place === 1 ? 'text-5xl' : 'text-4xl'} font-extrabold ${numCls}`}>
          {place}
        </span>
      </div>
    </motion.div>
  );

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="flex items-center justify-center relative">
        <div className="inline-flex items-center p-1 rounded-full bg-[#131a1d] border border-white/[0.08]">
          {(
            [
              {id: 'general', label: 'Общий оборот'},
              {id: 'pvp', label: 'PVP оборот'},
            ] as const
          ).map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`relative h-9 px-5 rounded-full text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  active ? 'text-white' : 'text-[#8b9a9e] hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="leadersModePill"
                    transition={{type: 'spring', stiffness: 420, damping: 32}}
                    className="absolute inset-0 rounded-full bg-white/14"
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
          Рейтинг полностью честный: здесь отображаются только реальные аккаунты из системы и их фактический оборот ставок в Stars. Никаких случайных или фейковых игроков — каждая ставка в Орбите, MineSlot, Кирке, Апгрейдере, UFC, PVP и кейсах автоматически засчитывается в оборот.
        </motion.div>
      )}

      {/* Podium */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end pt-6 px-1">
        {renderPodiumSlot(second, 2, 'h-34 sm:h-40', 'border-t-slate-200', 'from-[#283034] via-[#151a1d] to-[#0a0d0f]', 'text-slate-200')}
        {renderPodiumSlot(first, 1, 'h-46 sm:h-52', 'border-t-[#f5c542]', 'from-[#3d3111] via-[#1d180e] to-[#0a0d0f]', 'text-[#f5c542]')}
        {renderPodiumSlot(third, 3, 'h-28 sm:h-32', 'border-t-[#ea7e55]', 'from-[#3a2218] via-[#1b1310] to-[#0a0d0f]', 'text-[#ea7e55]')}
      </div>

      {/* Empty state CTA if no turnover yet */}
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
        <div className="space-y-3">
          {meRank > 0 && (
            <div className="rounded-2xl bg-[#11241e] border border-[#19f0a4]/30 px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-xs font-extrabold text-[#19f0a4] flex items-center gap-1 tabular-nums w-14">
                  <Trophy className="w-3.5 h-3.5" />
                  #{meRank}
                </span>
                <span className="text-sm font-bold text-white truncate">Ваша позиция по обороту</span>
              </div>
              <span className="text-sm font-extrabold text-[#19f0a4] tabular-nums flex items-center gap-1 shrink-0">
                <StarGlyph className="w-3.5 h-3.5" />
                {formatStars(getScore(ranked[meRank - 1]))}
              </span>
            </div>
          )}

          <div className="rounded-3xl bg-[#101618] border border-white/[0.06] divide-y divide-white/[0.06] overflow-hidden">
            {ranked.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{opacity: 0, x: -8}}
                animate={{opacity: 1, x: 0}}
                transition={{delay: idx * 0.04}}
                className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xs font-bold text-[#8b9a9e] w-9 tabular-nums">#{idx + 1}</span>
                  <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${item.avatarColor} flex items-center justify-center text-xs font-extrabold text-white shrink-0`}>
                    {initials(item.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">
                      {item.name} {item.isCurrentUser ? <span className="text-[#19f0a4]">(Вы)</span> : null}
                    </p>
                    <p className="text-[11px] text-[#8b9a9e] truncate">
                      {item.handle} · {ROLE_META[item.role].label}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-extrabold text-white tabular-nums flex items-center gap-1 shrink-0">
                  <StarGlyph className="w-3.5 h-3.5 text-[#f5b935]" />
                  {formatStars(getScore(item))}
                </span>
              </motion.div>
            ))}
            {rest.length === 0 && (
              <p className="px-4 py-3 text-xs text-[#6f7e82] text-center">
                Остальные места откроются по мере появления новых игроков и ставок.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
