import {motion} from 'framer-motion';
import {useMemo, useState} from 'react';
import {Info, Trophy, UserPlus} from 'lucide-react';
import {ROLE_META} from '../data/catalog';
import {formatStars} from '../store/useGameStore';
import type {ManagedPlayer} from '../types/app';
import {StarGlyph} from './GiftIcon';

interface LeadersViewProps {
  players: ManagedPlayer[];
  onPlayNow: () => void;
}

export function LeadersView({players, onPlayNow}: LeadersViewProps) {
  const [mode, setMode] = useState<'general' | 'pvp'>('general');
  const [showInfo, setShowInfo] = useState(false);

  const ranked = useMemo(() => {
    const scoreOf = (p: ManagedPlayer) => (mode === 'general' ? p.totalTurnover : p.pvpTurnover);
    return [...players]
      .filter((p) => !p.banned)
      .filter((p) => scoreOf(p) > 0)
      .sort((a, b) => scoreOf(b) - scoreOf(a));
  }, [players, mode]);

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
              className={`${place === 1 ? 'w-20 h-20 sm:w-22 sm:h-22 text-xl' : 'w-16 h-16 sm:w-18 sm:h-18 text-lg'} rounded-full bg-gradient-to-br ${player.avatarColor} border-2 ${place === 1 ? 'border-[#f5b935]' : place === 2 ? 'border-slate-300' : 'border-orange-400'} flex items-center justify-center font-extrabold text-white`}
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
            className={`${place === 1 ? 'w-20 h-20 sm:w-22 sm:h-22' : 'w-16 h-16 sm:w-18 sm:h-18'} rounded-full bg-[#13171d] border border-dashed border-white/15 flex items-center justify-center text-[#6d7787] mb-2`}
          >
            <UserPlus className="w-5 h-5" />
          </div>
          <p className="text-xs font-semibold text-[#6d7787]">Свободно</p>
          <p className="text-[11px] text-[#555e6d] mb-2">0 Stars</p>
        </>
      )}

      <div
        className={`w-full ${heightCls} rounded-t-xl bg-gradient-to-b ${gradCls} border-t-4 ${borderTopCls} flex items-start justify-center pt-4`}
      >
        <span className={`font-display ${place === 1 ? 'text-4xl' : 'text-3xl'} font-extrabold ${numCls}`}>
          {place}
        </span>
      </div>
    </motion.div>
  );

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center p-1 rounded-xl bg-[#13171d] border border-white/[0.08]">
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
                className={`h-8 px-4 rounded-lg text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'bg-[#1f2630] text-white' : 'text-[#8b95a5] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowInfo((v) => !v)}
          className="w-9 h-9 rounded-xl bg-[#13171d] hover:bg-[#191f28] border border-white/[0.08] flex items-center justify-center text-[#8b95a5] hover:text-white cursor-pointer shrink-0"
          aria-label="Как работает рейтинг оборота"
        >
          <Info className="w-4 h-4" />
        </button>
      </div>

      {showInfo && (
        <div className="rounded-xl bg-[#13171d] border border-white/[0.08] p-3.5 text-xs text-[#b7c0ce] leading-relaxed">
          Рейтинг полностью честный: здесь отображаются только реальные аккаунты и их фактический оборот ставок в Stars. Никаких случайных профилей — каждая ставка автоматически засчитывается в оборот.
        </div>
      )}

      {/* Podium */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end pt-4 px-1">
        {renderPodiumSlot(second, 2, 'h-32 sm:h-36', 'border-t-slate-300', 'from-[#1f242c] to-[#0f1217]', 'text-slate-300')}
        {renderPodiumSlot(first, 1, 'h-40 sm:h-46', 'border-t-[#f5b935]', 'from-[#2e2613] to-[#0f1217]', 'text-[#f5b935]')}
        {renderPodiumSlot(third, 3, 'h-26 sm:h-30', 'border-t-[#d97745]', 'from-[#2a1d17] to-[#0f1217]', 'text-[#ea8a59]')}
      </div>

      {/* Empty state CTA if no turnover yet */}
      {ranked.length === 0 ? (
        <div className="rounded-2xl bg-[#13171d] border border-white/[0.08] p-6 text-center space-y-3">
          <p className="text-base font-bold text-white">
            {mode === 'pvp' ? 'В PVP пока нет оборота' : 'Таблица оборота пока пуста'}
          </p>
          <p className="text-xs text-[#8b95a5] max-w-sm mx-auto">
            Сделайте первую ставку, чтобы занять 1-е место в рейтинге по обороту.
          </p>
          <button
            type="button"
            onClick={onPlayNow}
            className="h-10 px-5 rounded-xl emerald-cta text-sm font-extrabold cursor-pointer"
          >
            Перейти к играм
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {meRank > 0 && (
            <div className="rounded-xl bg-[#13171d] border border-[#16d88e]/30 px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-xs font-extrabold text-[#16d88e] flex items-center gap-1 tabular-nums w-14">
                  <Trophy className="w-3.5 h-3.5" />
                  #{meRank}
                </span>
                <span className="text-sm font-bold text-white truncate">Ваша позиция по обороту</span>
              </div>
              <span className="text-sm font-extrabold text-[#16d88e] tabular-nums flex items-center gap-1 shrink-0">
                <StarGlyph className="w-3.5 h-3.5" />
                {formatStars(getScore(ranked[meRank - 1]))}
              </span>
            </div>
          )}

          <div className="rounded-2xl bg-[#13171d] border border-white/[0.07] divide-y divide-white/[0.06] overflow-hidden">
            {ranked.map((item, idx) => (
              <div
                key={item.id}
                className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-white/[0.02]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xs font-bold text-[#8b95a5] w-8 tabular-nums">#{idx + 1}</span>
                  <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${item.avatarColor} flex items-center justify-center text-xs font-extrabold text-white shrink-0`}>
                    {initials(item.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">
                      {item.name} {item.isCurrentUser ? <span className="text-[#16d88e]">(Вы)</span> : null}
                    </p>
                    <p className="text-[11px] text-[#8b95a5] truncate">
                      {item.handle} · {ROLE_META[item.role].label}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-extrabold text-white tabular-nums flex items-center gap-1 shrink-0">
                  <StarGlyph className="w-3.5 h-3.5 text-[#f5b935]" />
                  {formatStars(getScore(item))}
                </span>
              </div>
            ))}
            {rest.length === 0 && (
              <p className="px-4 py-3 text-xs text-[#6d7787] text-center">
                Остальные места откроются по мере появления новых игроков и ставок.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
