import {useState} from 'react';
import {ArrowRight} from 'lucide-react';
import {GIFTS, RARITY_STYLES} from '../../data/catalog';
import {formatStars, round2} from '../../store/useGameStore';
import type {GiftDefinition} from '../../types/app';
import {soundFX} from '../../utils/sound';
import {GiftIcon, StarGlyph} from '../GiftIcon';

interface UpgraderGameProps {
  balance: number;
  soundEnabled: boolean;
  spendStars: (amount: number, title: string, subtitle: string) => boolean;
  addGiftToInventory: (gift: GiftDefinition) => void;
  showToast: (text: string, tone?: 'emerald' | 'gold' | 'red') => void;
}

export function UpgraderGame({
  balance,
  soundEnabled,
  spendStars,
  addGiftToInventory,
  showToast,
}: UpgraderGameProps) {
  const [stake, setStake] = useState(120);
  const [target, setTarget] = useState<GiftDefinition>(GIFTS.find((g) => g.id === 'watch') || GIFTS[0]);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [lastResult, setLastResult] = useState<'win' | 'lose' | null>(null);

  const chance = Math.min(82, Math.max(4, round2((stake / target.price) * 90)));
  const candidates = GIFTS.filter((g) => g.price >= 260).sort((a, b) => a.price - b.price);

  const handleUpgrade = () => {
    if (spinning) return;
    if (stake > balance) {
      showToast('Недостаточно Stars', 'red');
      return;
    }
    const ok = spendStars(stake, 'Апгрейдер: ставка', `Цель: ${target.name}`);
    if (!ok) return;

    setSpinning(true);
    setLastResult(null);
    soundFX.click(soundEnabled);

    const roll = Math.random() * 100;
    const isWin = roll <= chance;
    const landingDeg = isWin
      ? Math.max(4, Math.random() * (chance * 3.6 - 6))
      : chance * 3.6 + 8 + Math.random() * (346 - chance * 3.6);
    const nextRot = rotation + 1440 + landingDeg;
    setRotation(nextRot);

    window.setTimeout(() => {
      setSpinning(false);
      if (isWin) {
        setLastResult('win');
        addGiftToInventory(target);
        soundFX.win(soundEnabled);
        showToast(`Успешный апгрейд! Получен «${target.name}»`, 'emerald');
      } else {
        setLastResult('lose');
        soundFX.crash(soundEnabled);
        showToast('Не повезло — попробуйте снова', 'red');
      }
    }, 2600);
  };

  const dash = `${(chance / 100) * 534} 534`;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        {/* Stake Card */}
        <div className="lg:col-span-3 rounded-3xl bg-[#121719] border border-white/[0.07] p-4 flex flex-col items-center text-center gap-3">
          <p className="text-xs font-semibold text-[#8b9a9e]">Ваша ставка</p>
          <GiftIcon name="coffee" className="w-20 h-20" />
          <div className="w-full flex items-center gap-2 bg-[#181f22] rounded-2xl px-3 h-11">
            <StarGlyph className="w-4 h-4 text-[#f5b935]" />
            <input
              type="number"
              min={15}
              disabled={spinning}
              value={stake}
              onChange={(e) => setStake(Math.max(15, Number(e.target.value) || 15))}
              className="w-full bg-transparent text-white font-bold tabular-nums focus:outline-none text-center"
            />
          </div>
          <input
            type="range"
            min={20}
            max={Math.min(Math.max(200, Math.floor(target.price * 0.85)), Math.max(200, Math.floor(balance)))}
            value={stake}
            disabled={spinning}
            onChange={(e) => setStake(Number(e.target.value))}
            className="w-full accent-[#19f0a4] cursor-pointer"
            aria-label="Сумма ставки для апгрейда"
          />
        </div>

        {/* Wheel */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center py-2">
          <div className="relative w-60 h-60 flex items-center justify-center">
            <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
              <circle cx="100" cy="100" r="85" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="14" />
              <circle
                cx="100"
                cy="100"
                r="85"
                fill="none"
                stroke="#19f0a4"
                strokeWidth="14"
                strokeDasharray={dash}
                strokeLinecap="round"
              />
            </svg>
            {/* Pointer */}
            <div
              className="absolute inset-0 flex items-start justify-center transition-transform"
              style={{
                transform: `rotate(${rotation}deg)`,
                transitionDuration: spinning ? '2500ms' : '0ms',
                transitionTimingFunction: 'cubic-bezier(0.12, 0.85, 0.16, 1)',
              }}
            >
              <div className="w-0 h-0 border-l-[9px] border-r-[9px] border-t-[16px] border-l-transparent border-r-transparent border-t-white -mt-1 drop-shadow-[0_0_8px_rgba(255,255,255,0.7)]" />
            </div>

            <div className="absolute inset-8 rounded-full bg-[#121719] border border-white/[0.08] flex flex-col items-center justify-center text-center">
              <span className="font-display text-3xl font-extrabold text-white tabular-nums">
                {chance.toFixed(1)}%
              </span>
              <span className="text-xs text-[#8b9a9e] mt-1">
                {lastResult === 'win'
                  ? 'Выигрыш!'
                  : lastResult === 'lose'
                  ? 'Мимо'
                  : `Коэф. ${(target.price / Math.max(1, stake)).toFixed(2)}x`}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={spinning}
            onClick={handleUpgrade}
            className="mt-4 w-full max-w-xs h-13 rounded-2xl emerald-cta font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <span>{spinning ? 'Крутим...' : 'Попробовать апгрейд'}</span>
            {!spinning && <ArrowRight className="w-4 h-4" />}
          </button>
        </div>

        {/* Target Gift */}
        <div className={`lg:col-span-3 rounded-3xl bg-gradient-to-b ${RARITY_STYLES[target.rarity].cardBg} border ${RARITY_STYLES[target.rarity].border} p-4 flex flex-col items-center text-center gap-2`}>
          <p className="text-xs font-semibold text-[#cbd5e1]">Цель апгрейда</p>
          <GiftIcon name={target.icon} className="w-20 h-20" />
          <p className="text-sm font-bold text-white">{target.name}</p>
          <p className="text-sm font-extrabold text-[#f5b935] tabular-nums flex items-center gap-1">
            <StarGlyph className="w-3.5 h-3.5" />
            {formatStars(target.price)}
          </p>
        </div>
      </div>

      {/* Choose target grid */}
      <div>
        <h3 className="text-sm font-bold text-white mb-2.5">Выберите подарок-цель</h3>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
          {candidates.map((item) => {
            const active = item.id === target.id;
            const style = RARITY_STYLES[item.rarity];
            return (
              <button
                key={item.id}
                type="button"
                disabled={spinning}
                onClick={() => setTarget(item)}
                className={`rounded-2xl bg-gradient-to-b ${style.cardBg} border p-2.5 flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                  active ? 'border-[#19f0a4] ring-1 ring-[#19f0a4]/50' : style.border
                }`}
              >
                <GiftIcon name={item.icon} className="w-12 h-12" />
                <span className="text-[11px] font-bold text-white truncate max-w-full">{item.name}</span>
                <span className="text-[11px] font-bold text-[#f5b935] tabular-nums flex items-center gap-0.5">
                  <StarGlyph className="w-3 h-3" />
                  {formatStars(item.price)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
