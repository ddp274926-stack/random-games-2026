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
      className="relative rounded-xl bg-[#13171d] border border-white/[0.07] overflow-hidden flex items-center"
    >
      <div className="relative z-10 px-3 py-2 bg-[#13171d] border-r border-white/[0.06] flex items-center gap-1.5 shrink-0">
        <span className="w-1.5 h-1.5 rounded-full bg-[#16d88e] shrink-0" />
        <span className="text-[10px] font-extrabold tracking-wider text-[#8b95a5] uppercase whitespace-nowrap">
          Live
        </span>
      </div>

      <div className="flex-1 overflow-hidden py-1.5 pl-2">
        <div className="animate-live-marquee gap-1.5 pr-2">
          {loopItems.map((drop, idx) => {
            const st = RARITY_STYLES[drop.rarity] || RARITY_STYLES.common;
            return (
              <button
                key={`${drop.id}-${idx}`}
                type="button"
                onClick={() => onClickItem?.(drop)}
                className={`flex items-center gap-2 rounded-lg bg-[#181d25] hover:bg-[#1e2530] border ${
                  drop.isSelf ? 'border-[#16d88e]/40' : st.border
                } px-2 py-1 text-left shrink-0 transition-colors cursor-pointer`}
              >
                {drop.icon ? (
                  <GiftIcon name={drop.icon} className="w-6 h-6 shrink-0" />
                ) : (
                  <span className="w-6 h-6 rounded-md bg-amber-500/15 text-[#f5b935] flex items-center justify-center shrink-0">
                    <Flame className="w-3.5 h-3.5" />
                  </span>
                )}
                <div className="min-w-0 leading-tight">
                  <p className="text-[11px] font-bold text-white truncate max-w-[104px]">
                    {drop.itemName}
                  </p>
                  <p className="text-[10px] text-[#8b95a5] flex items-center gap-1.5 whitespace-nowrap tabular-nums">
                    <span className={drop.isSelf ? 'text-[#16d88e] font-semibold' : ''}>
                      {drop.isSelf ? 'Вы' : drop.playerName}
                    </span>
                    <span className="text-[#f5b935] font-bold">{drop.valueLabel}</span>
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pointer-events-none absolute right-0 inset-y-0 w-8 bg-gradient-to-l from-[#13171d] to-transparent z-10" />
    </section>
  );
}
