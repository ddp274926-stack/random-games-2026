import {Flame} from 'lucide-react';
import {RARITY_STYLES} from '../data/catalog';
import type {LiveDropItem} from '../types/app';
import {GiftIcon} from './GiftIcon';

interface LiveDropsStripProps {
  drops: LiveDropItem[];
  onClickItem?: (drop: LiveDropItem) => void;
}

export function LiveDropsStrip({drops, onClickItem}: LiveDropsStripProps) {
  if (!drops.length) return null;
  const loopItems = [...drops, ...drops];

  return (
    <section
      aria-label="Живая лента выигрышей"
      className="relative rounded-2xl bg-[#0d1315]/90 border border-white/[0.07] overflow-hidden flex items-center"
    >
      <div className="relative z-10 px-3 py-2.5 bg-gradient-to-r from-[#0d1315] via-[#0d1315] to-transparent flex items-center gap-1.5 shrink-0">
        <span className="w-2 h-2 rounded-full bg-[#19f0a4] animate-pulse shrink-0" />
        <span className="text-[11px] font-extrabold tracking-wide text-[#19f0a4] uppercase whitespace-nowrap">
          Live
        </span>
      </div>

      <div className="flex-1 overflow-hidden py-1.5">
        <div className="animate-live-marquee gap-2 pr-2">
          {loopItems.map((drop, idx) => {
            const st = RARITY_STYLES[drop.rarity] || RARITY_STYLES.common;
            return (
              <button
                key={`${drop.id}-${idx}`}
                type="button"
                onClick={() => onClickItem?.(drop)}
                className={`group flex items-center gap-2 rounded-xl bg-gradient-to-r ${st.cardBg} border ${
                  drop.isSelf ? 'border-[#19f0a4]/50' : st.border
                } px-2.5 py-1.5 text-left shrink-0 transition-transform hover:scale-[1.03] cursor-pointer`}
              >
                {drop.icon ? (
                  <GiftIcon name={drop.icon} className="w-7 h-7 shrink-0 drop-shadow" />
                ) : (
                  <span className="w-7 h-7 rounded-lg bg-amber-500/20 text-[#f5b935] flex items-center justify-center shrink-0">
                    <Flame className="w-4 h-4" />
                  </span>
                )}
                <div className="min-w-0 leading-tight">
                  <p className="text-[11px] font-bold text-white truncate max-w-[110px]">
                    {drop.itemName}
                  </p>
                  <p className="text-[10px] text-[#9fb0b5] flex items-center gap-1.5 whitespace-nowrap tabular-nums">
                    <span className={drop.isSelf ? 'text-[#19f0a4] font-bold' : ''}>
                      {drop.isSelf ? 'Вы' : drop.playerName}
                    </span>
                    <span className="text-[#f5b935] font-extrabold">{drop.valueLabel}</span>
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pointer-events-none absolute right-0 inset-y-0 w-10 bg-gradient-to-l from-[#0d1315] to-transparent z-10" />
    </section>
  );
}
