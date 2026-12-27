import {useMemo, useState} from 'react';
import {ArrowRight, Gem} from 'lucide-react';
import {GIFTS} from '../../data/catalog';
import {formatStars, round2} from '../../store/useGameStore';
import type {GiftDefinition} from '../../types/app';
import {soundFX} from '../../utils/sound';
import {GiftIcon, StarGlyph} from '../GiftIcon';

interface UpgraderGameProps {
  balance: number;
  soundEnabled: boolean;
  rtpPct?: number;
  spendStars: (amount: number, title: string, subtitle: string) => boolean;
  addGiftToInventory: (gift: GiftDefinition) => void;
  showToast: (text: string, tone?: 'emerald' | 'gold' | 'red') => void;
}

const COLLECTIBLE_STICKER_KEYS = new Set([
  'instantRamen',
  'snakeBox',
  'deskCalendar',
  'retroWatch',
]);

function NftCollectibleTile({
  item,
  size = 'grid',
  active = false,
}: {
  item: GiftDefinition;
  size?: 'grid' | 'hero';
  active?: boolean;
}) {
  const isFullArt = COLLECTIBLE_STICKER_KEYS.has(item.icon);
  const backdrop = item.nftBackdrop || 'from-[#28353b] via-[#1f292e] to-[#151c20]';
  const serial = item.nftSerial || '#1,024';

  if (size === 'hero') {
    return (
      <div
        className={`relative w-full max-w-[200px] aspect-square rounded-3xl overflow-hidden bg-gradient-to-b ${backdrop} border border-white/15 shadow-[0_14px_34px_rgba(0,0,0,0.5)]`}
      >
        {/* Top-left collectible diamond mark */}
        <span className="absolute top-2.5 left-2.5 z-10 w-6 h-6 rounded-full bg-white/95 text-[#11171a] flex items-center justify-center shadow-sm">
          <Gem className="w-3.5 h-3.5" />
        </span>

        {/* Angled Telegram serial ribbon */}
        <span className="absolute top-[13px] -right-[26px] z-10 w-[104px] rotate-45 bg-black/45 backdrop-blur-sm border-y border-white/15 text-[10px] font-bold text-white text-center py-0.5 tabular-nums shadow-sm">
          {serial}
        </span>

        {/* Artwork */}
        {isFullArt ? (
          <GiftIcon
            name={item.icon}
            className="w-full h-full !rounded-none !border-0 !shadow-none object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-5">
            <GiftIcon
              name={item.icon}
              className="w-full h-full rounded-2xl object-cover shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
            />
          </div>
        )}

        {/* Bottom price pill */}
        <div className="absolute bottom-2.5 inset-x-0 flex justify-center z-10 px-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 px-3 py-1 text-xs font-extrabold text-white tabular-nums shadow-lg">
            <StarGlyph className="w-3.5 h-3.5 text-[#f5b935]" />
            {formatStars(item.price)}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full aspect-square rounded-2xl overflow-hidden bg-gradient-to-b ${backdrop} transition-all ${
        active
          ? 'ring-2 ring-[#19f0a4] shadow-[0_0_20px_rgba(25,240,164,0.35)] scale-[1.02]'
          : 'border border-white/10 group-hover:border-white/25'
      }`}
    >
      {/* Top-left collectible diamond mark */}
      <span className="absolute top-1.5 left-1.5 z-10 w-4 h-4 rounded-full bg-white/95 text-[#11171a] flex items-center justify-center shadow-sm">
        <Gem className="w-2.5 h-2.5" />
      </span>

      {/* Angled Telegram serial ribbon */}
      <span className="absolute top-[10px] -right-[24px] z-10 w-[86px] rotate-45 bg-black/45 backdrop-blur-sm text-[8px] font-bold text-white text-center py-[1.5px] tabular-nums">
        {serial}
      </span>

      {/* Artwork */}
      {isFullArt ? (
        <GiftIcon
          name={item.icon}
          className="w-full h-full !rounded-none !border-0 !shadow-none object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center p-2.5">
          <GiftIcon
            name={item.icon}
            className="w-full h-full rounded-xl object-cover shadow-md"
          />
        </div>
      )}

      {/* Bottom price pill */}
      <div className="absolute bottom-1.5 inset-x-0 flex justify-center z-10 px-1">
        <span className="inline-flex items-center gap-0.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 px-2 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
          <StarGlyph className="w-2.5 h-2.5 text-[#f5b935]" />
          {formatStars(item.price)}
        </span>
      </div>
    </div>
  );
}

export function UpgraderGame({
  balance,
  soundEnabled,
  rtpPct = 90,
  spendStars,
  addGiftToInventory,
  showToast,
}: UpgraderGameProps) {
  const candidates = useMemo(() => {
    const seen = new Set<string>();
    return GIFTS.filter((g) => {
      if (!g.isNft || g.id === 'crystal') return false;
      if (seen.has(g.icon)) return false;
      seen.add(g.icon);
      return true;
    }).sort((a, b) => a.price - b.price);
  }, []);

  const [stake, setStake] = useState(120);
  const [target, setTarget] = useState<GiftDefinition>(
    () => candidates.find((g) => g.id === 'instantRamen') || candidates[0] || GIFTS[0]
  );
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [lastResult, setLastResult] = useState<'win' | 'lose' | null>(null);

  const safeRtp = Math.min(99, Math.max(50, Number(rtpPct) || 90));
  const chance = Math.min(85, Math.max(2, round2((stake / Math.max(1, target.price)) * safeRtp)));
  const maxSlider = Math.max(
    50,
    Math.min(
      Math.floor(target.price * 0.85),
      balance > 50 ? Math.floor(balance) : Math.floor(target.price * 0.85)
    )
  );
  const clampedStake = Math.min(stake, maxSlider);

  const handleSelectTarget = (item: GiftDefinition) => {
    if (spinning) return;
    setTarget(item);
    const nextMax = Math.max(20, Math.floor(item.price * 0.85));
    if (stake > nextMax) setStake(nextMax);
  };

  const handleUpgrade = () => {
    if (spinning) return;
    if (clampedStake > balance) {
      showToast('Недостаточно Stars', 'red');
      return;
    }
    const ok = spendStars(clampedStake, 'Апгрейдер: ставка', `Цель: ${target.name}`);
    if (!ok) return;

    setSpinning(true);
    setLastResult(null);
    soundFX.click(soundEnabled);

    const roll = Math.random() * 100;
    const isWin = roll <= chance;
    const landingDeg = isWin
      ? Math.max(4, Math.random() * (chance * 3.6 - 6))
      : chance * 3.6 + 8 + Math.random() * Math.max(10, 346 - chance * 3.6);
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
    <div className="space-y-5 pb-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        {/* Stake Card */}
        <div className="lg:col-span-3 rounded-3xl bg-[#121719] border border-white/[0.07] p-4 flex flex-col items-center text-center gap-3">
          <p className="text-xs font-semibold text-[#8b9a9e]">Ваша ставка</p>

          {/* Clean Stars stake emblem */}
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#f5b935]/20 via-[#f5b935]/10 to-transparent border border-[#f5b935]/30 flex items-center justify-center shadow-[0_0_24px_rgba(245,185,53,0.18)]">
            <StarGlyph className="w-8 h-8 text-[#f5b935]" />
          </div>

          <div className="w-full flex items-center gap-2 bg-[#181f22] border border-white/[0.06] rounded-2xl px-3 h-11">
            <StarGlyph className="w-4 h-4 text-[#f5b935] shrink-0" />
            <input
              type="number"
              min={15}
              max={maxSlider}
              disabled={spinning}
              value={clampedStake}
              onChange={(e) => setStake(Math.max(15, Number(e.target.value) || 15))}
              className="w-full bg-transparent text-white font-bold tabular-nums focus:outline-none text-center"
            />
          </div>

          <input
            type="range"
            min={15}
            max={maxSlider}
            value={clampedStake}
            disabled={spinning}
            onChange={(e) => setStake(Number(e.target.value))}
            className="w-full accent-[#19f0a4] cursor-pointer"
            aria-label="Сумма ставки для апгрейда"
          />

          <div className="w-full grid grid-cols-3 gap-1.5">
            {[25, 50, 75].map((pct) => {
              const val = Math.max(15, Math.min(maxSlider, Math.round((target.price * (pct / 100)) * 0.85)));
              return (
                <button
                  key={pct}
                  type="button"
                  disabled={spinning}
                  onClick={() => setStake(val)}
                  className="h-8 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.06] text-[11px] font-bold text-[#cbd5e1] cursor-pointer transition-colors"
                >
                  {pct}%
                </button>
              );
            })}
          </div>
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
                  : `Коэф. ${(target.price / Math.max(1, clampedStake)).toFixed(2)}x`}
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

        {/* Target NFT Gift */}
        <div className="lg:col-span-3 rounded-3xl bg-[#121719] border border-white/[0.07] p-4 flex flex-col items-center text-center gap-2.5">
          <p className="text-xs font-semibold text-[#8b9a9e]">Цель апгрейда</p>
          <NftCollectibleTile item={target} size="hero" />
          <p className="text-sm font-extrabold text-white truncate max-w-full">{target.name}</p>
        </div>
      </div>

      {/* Choose target NFT grid — sorted from cheapest to most expensive */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-bold text-white">Коллекционные NFT-подарки</h3>
          <span className="text-[11px] font-semibold text-[#8b9a9e]">От дешёвых к дорогим</span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5 sm:gap-3">
          {candidates.map((item) => {
            const active = item.id === target.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={spinning}
                onClick={() => handleSelectTarget(item)}
                className="group flex flex-col items-center gap-1.5 text-center cursor-pointer focus:outline-none disabled:opacity-60"
              >
                <NftCollectibleTile item={item} active={active} />
                <span
                  className={`text-[11px] font-bold truncate max-w-full ${
                    active ? 'text-[#19f0a4]' : 'text-[#dbe4e2]'
                  }`}
                >
                  {item.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
