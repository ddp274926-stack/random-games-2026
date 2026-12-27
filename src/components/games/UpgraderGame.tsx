import {useMemo, useState} from 'react';
import {ArrowRight, Gem, Search} from 'lucide-react';
import {GIFTS} from '../../data/catalog';
import {formatStars, round2} from '../../store/useGameStore';
import type {GiftDefinition, OwnedGift} from '../../types/app';
import {soundFX} from '../../utils/sound';
import {GiftIcon, StarGlyph} from '../GiftIcon';

interface UpgraderGameProps {
  balance: number;
  inventory?: OwnedGift[];
  soundEnabled: boolean;
  rtpPct?: number;
  giftPrices?: Record<string, number>;
  spendStars: (amount: number, title: string, subtitle: string) => boolean;
  consumeGiftForUpgrade?: (instanceId: string, targetName: string) => number;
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
  mult,
  active = false,
}: {
  item: GiftDefinition;
  mult: number;
  active?: boolean;
}) {
  const isFullArt = COLLECTIBLE_STICKER_KEYS.has(item.icon);
  const backdrop = item.nftBackdrop || 'from-[#28353b] via-[#1f292e] to-[#151c20]';
  const serial = item.nftSerial || '#1,024';

  return (
    <div
      className={`relative rounded-2xl overflow-hidden bg-[#141a1d] border transition-all flex flex-col items-center p-2 sm:p-2.5 gap-1.5 ${
        active
          ? 'border-[#19f0a4] ring-1 ring-[#19f0a4]/60 shadow-[0_0_22px_rgba(25,240,164,0.28)]'
          : 'border-white/[0.07] hover:border-white/20'
      }`}
    >
      {/* Top multiplier pill matching reference */}
      <span className="inline-flex items-center justify-center rounded-full bg-[#0f3a2c] border border-[#19f0a4]/30 px-2.5 py-0.5 text-[11px] font-extrabold text-[#19f0a4] tabular-nums">
        x{mult.toFixed(2)}
      </span>

      {/* Collectible Telegram NFT Square Card */}
      <div className={`relative w-full aspect-square rounded-xl overflow-hidden bg-gradient-to-b ${backdrop} border border-white/10`}>
        {/* Top-left gem badge */}
        <span className="absolute top-1.5 left-1.5 z-10 w-4 h-4 rounded-full bg-white/95 text-[#11171a] flex items-center justify-center shadow-sm">
          <Gem className="w-2.5 h-2.5" />
        </span>
        {/* Angled Telegram serial ribbon */}
        <span className="absolute top-[9px] -right-[25px] z-10 w-[84px] rotate-45 bg-black/50 backdrop-blur-sm text-[8px] font-bold text-white text-center py-[1px] tabular-nums">
          {serial}
        </span>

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
      </div>

      {/* Name + Star price */}
      <span className="text-[11px] font-semibold text-[#b8c4c8] truncate max-w-full leading-tight">
        {item.name}
      </span>
      <span className="text-xs font-extrabold text-white tabular-nums flex items-center gap-1">
        <StarGlyph className="w-3 h-3 text-[#f5b935]" />
        {formatStars(item.price)}
      </span>
    </div>
  );
}

export function UpgraderGame({
  balance,
  inventory = [],
  soundEnabled,
  rtpPct = 90,
  giftPrices = {},
  spendStars,
  consumeGiftForUpgrade,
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
    })
      .map((g) => ({
        ...g,
        price: giftPrices[g.id] && giftPrices[g.id] >= 10 ? giftPrices[g.id] : g.price,
      }))
      .sort((a, b) => a.price - b.price);
  }, [giftPrices]);

  const [stakeTab, setStakeTab] = useState<'stars' | 'gifts'>('stars');
  const [stake, setStake] = useState(10);
  const [selectedGiftId, setSelectedGiftId] = useState<string>('');
  const [selectedTargetId, setSelectedTargetId] = useState<string>('instantRamen');
  const [query, setQuery] = useState('');
  const [activeMultChip, setActiveMultChip] = useState<number | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [lastResult, setLastResult] = useState<'win' | 'lose' | null>(null);

  const unlockedGifts = useMemo(
    () =>
      inventory
        .filter((g) => !g.locked)
        .map((g) => ({
          ...g,
          price: giftPrices[g.giftId] && giftPrices[g.giftId] >= 10 ? giftPrices[g.giftId] : g.price,
        })),
    [inventory, giftPrices]
  );

  const selectedOwnedGift =
    unlockedGifts.find((g) => g.instanceId === selectedGiftId) || unlockedGifts[0] || null;

  const target =
    candidates.find((g) => g.id === selectedTargetId) || candidates[0] || GIFTS[0];

  const filteredCandidates = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return candidates;
    return candidates.filter((c) => c.name.toLowerCase().includes(q));
  }, [candidates, query]);

  const effectiveStake =
    stakeTab === 'gifts' && selectedOwnedGift
      ? Math.max(10, Math.min(Math.floor(target.price * 0.9), selectedOwnedGift.price))
      : Math.max(10, Math.min(Math.max(10, Math.floor(target.price * 0.9)), Math.round(stake) || 10));

  const safeRtp = Math.min(99, Math.max(50, Number(rtpPct) || 90));
  const chance = Math.min(85, Math.max(1, round2((effectiveStake / Math.max(1, target.price)) * safeRtp)));
  const currentMult = round2(target.price / Math.max(1, effectiveStake));
  const approxUsd = (effectiveStake * 0.013).toFixed(2);

  const applyMultPreset = (mult: number) => {
    if (spinning) return;
    setStakeTab('stars');
    setActiveMultChip(mult);
    const needed = Math.max(10, Math.min(Math.floor(target.price * 0.88), Math.round(target.price / mult)));
    setStake(needed);
  };

  const handleSelectTarget = (item: GiftDefinition) => {
    if (spinning) return;
    setSelectedTargetId(item.id);
    if (activeMultChip) {
      const needed = Math.max(10, Math.min(Math.floor(item.price * 0.88), Math.round(item.price / activeMultChip)));
      setStake(needed);
    }
  };

  const handleUpgrade = () => {
    if (spinning) return;
    let stakeUsed = effectiveStake;

    if (stakeTab === 'gifts') {
      if (!selectedOwnedGift || !consumeGiftForUpgrade) {
        showToast('Нет доступных подарков в инвентаре', 'red');
        return;
      }
      if (selectedOwnedGift.price >= target.price) {
        showToast('Выберите NFT-цель дороже вашего подарка', 'red');
        return;
      }
      const consumed = consumeGiftForUpgrade(selectedOwnedGift.instanceId, target.name);
      if (!consumed) {
        showToast('Не удалось списать подарок', 'red');
        return;
      }
      stakeUsed = consumed;
    } else {
      if (stakeUsed > balance) {
        showToast('Недостаточно Stars', 'red');
        return;
      }
      const ok = spendStars(stakeUsed, 'Апгрейдер: ставка', `Цель: ${target.name}`);
      if (!ok) return;
    }

    setSpinning(true);
    setLastResult(null);
    soundFX.click(soundEnabled);

    const winChance = Math.min(85, Math.max(1, round2((stakeUsed / Math.max(1, target.price)) * safeRtp)));
    const roll = Math.random() * 100;
    const isWin = roll <= winChance;
    const landingDeg = isWin
      ? Math.max(3, Math.random() * Math.max(4, winChance * 3.6 - 5))
      : winChance * 3.6 + 8 + Math.random() * Math.max(10, 344 - winChance * 3.6);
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
    <div className="space-y-4 pb-8 max-w-4xl mx-auto">
      {/* Top Tabs: Звёзды | Подарки + Bet Box matching screenshot */}
      <div className="rounded-3xl bg-[#101618] border border-white/[0.07] overflow-hidden">
        <div className="grid grid-cols-2 bg-[#0b1012] border-b border-white/[0.06] p-1">
          <button
            type="button"
            disabled={spinning}
            onClick={() => setStakeTab('stars')}
            className={`h-10 rounded-2xl text-sm font-bold transition-all cursor-pointer ${
              stakeTab === 'stars'
                ? 'bg-[#172124] text-white shadow-sm'
                : 'text-[#8b9a9e] hover:text-white'
            }`}
          >
            Звёзды
          </button>
          <button
            type="button"
            disabled={spinning}
            onClick={() => setStakeTab('gifts')}
            className={`h-10 rounded-2xl text-sm font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              stakeTab === 'gifts'
                ? 'bg-[#172124] text-white shadow-sm'
                : 'text-[#8b9a9e] hover:text-white'
            }`}
          >
            <span>Подарки</span>
            {unlockedGifts.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#19f0a4]/20 text-[#19f0a4] text-[10px] font-extrabold tabular-nums">
                {unlockedGifts.length}
              </span>
            )}
          </button>
        </div>

        <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          {/* Left/Top: Clean Stake Control (no coffee cup) */}
          <div className="md:col-span-6 space-y-3">
            {stakeTab === 'stars' ? (
              <>
                <p className="text-center text-sm text-[#8b9a9e] font-medium">Введите сумму ставки</p>
                <div className="flex flex-col items-center">
                  <div className="flex items-center gap-2">
                    <StarGlyph className="w-5 h-5 text-white" />
                    <input
                      type="number"
                      min={10}
                      max={Math.max(10, Math.floor(target.price * 0.9))}
                      disabled={spinning}
                      value={stake}
                      onChange={(e) => {
                        setActiveMultChip(null);
                        setStake(Math.max(10, Number(e.target.value) || 10));
                      }}
                      className="w-28 bg-transparent text-center text-3xl font-extrabold text-white tabular-nums focus:outline-none"
                      aria-label="Сумма ставки"
                    />
                  </div>
                  <span className="text-xs text-[#8b9a9e] tabular-nums">≈ ${approxUsd}</span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={spinning}
                    onClick={() => {
                      setActiveMultChip(null);
                      setStake((v) => Math.max(10, v - 10));
                    }}
                    className="h-11 rounded-2xl bg-[#172023] hover:bg-[#212c30] text-sm font-bold text-white cursor-pointer"
                  >
                    −10
                  </button>
                  <button
                    type="button"
                    disabled={spinning}
                    onClick={() => {
                      setActiveMultChip(null);
                      setStake((v) => Math.min(Math.floor(target.price * 0.9), v + 50));
                    }}
                    className="h-11 rounded-2xl bg-[#172023] hover:bg-[#212c30] text-sm font-bold text-white cursor-pointer"
                  >
                    +50
                  </button>
                  <button
                    type="button"
                    disabled={spinning}
                    onClick={() => {
                      setActiveMultChip(null);
                      const maxBal = Math.max(10, Math.min(Math.floor(balance), Math.floor(target.price * 0.85)));
                      setStake(maxBal);
                    }}
                    className="h-11 rounded-2xl bg-[#172023] hover:bg-[#212c30] text-sm font-bold text-white cursor-pointer"
                  >
                    MAX
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-2.5">
                <p className="text-center text-sm text-[#8b9a9e] font-medium">Выберите подарок из инвентаря</p>
                {unlockedGifts.length === 0 ? (
                  <div className="rounded-2xl bg-[#161e21] border border-white/[0.06] py-6 px-4 text-center text-xs text-[#8b9a9e]">
                    В инвентаре нет свободных подарков — откройте кейсы или ставьте в Stars.
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto pr-1">
                    {unlockedGifts.map((g) => {
                      const active = selectedOwnedGift?.instanceId === g.instanceId;
                      return (
                        <button
                          key={g.instanceId}
                          type="button"
                          onClick={() => setSelectedGiftId(g.instanceId)}
                          className={`rounded-2xl p-2 flex flex-col items-center gap-1 border cursor-pointer ${
                            active
                              ? 'bg-[#19f0a4]/12 border-[#19f0a4]/50'
                              : 'bg-[#161e21] border-white/[0.06]'
                          }`}
                        >
                          <GiftIcon name={g.icon} className="w-10 h-10 rounded-xl" />
                          <span className="text-[10px] font-bold text-white truncate max-w-full">{g.name}</span>
                          <span className="text-[10px] font-extrabold text-[#f5b935] tabular-nums">★ {formatStars(g.price)}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              disabled={spinning || (stakeTab === 'gifts' && !selectedOwnedGift)}
              onClick={handleUpgrade}
              className="btn-shimmer w-full h-12 rounded-2xl emerald-cta font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>{spinning ? 'Крутим...' : `Апгрейд на ${target.name}`}</span>
              {!spinning && <ArrowRight className="w-4 h-4" />}
            </button>
          </div>

          {/* Right/Bottom: Compact Wheel & Target Readout */}
          <div className="md:col-span-6 flex items-center justify-center gap-4">
            <div className="relative w-44 h-44 sm:w-48 sm:h-48 flex items-center justify-center shrink-0">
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
              <div
                className="absolute inset-0 flex items-start justify-center transition-transform"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transitionDuration: spinning ? '2500ms' : '0ms',
                  transitionTimingFunction: 'cubic-bezier(0.12, 0.85, 0.16, 1)',
                }}
              >
                <div className="w-0 h-0 border-l-[8px] border-r-[8px] border-t-[15px] border-l-transparent border-r-transparent border-t-white -mt-1 drop-shadow-[0_0_8px_rgba(255,255,255,0.75)]" />
              </div>

              <div className="absolute inset-7 rounded-full bg-[#121719] border border-white/[0.08] flex flex-col items-center justify-center text-center px-2">
                <span className="font-display text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
                  {chance.toFixed(1)}%
                </span>
                <span className="text-[11px] font-bold text-[#19f0a4] mt-0.5 tabular-nums">
                  {lastResult === 'win'
                    ? 'Выигрыш!'
                    : lastResult === 'lose'
                    ? 'Мимо'
                    : `x${currentMult.toFixed(2)}`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Цель апгрейда card matching Screenshot_20261227_193528 */}
      <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <h3 className="text-base font-extrabold text-white shrink-0">Цель апгрейда</h3>
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-4 h-4 text-[#6f7e82] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск коллекции"
              className="w-full h-9 rounded-full bg-[#161e21] border border-white/[0.07] pl-9 pr-3 text-xs text-white placeholder:text-[#6f7e82] focus:outline-none focus:border-[#19f0a4]/40"
            />
          </div>
        </div>

        {/* Multiplier Preset Chips */}
        <div className="grid grid-cols-6 gap-1.5">
          {[1.5, 2, 3, 4, 5, 10].map((mult) => {
            const active = activeMultChip === mult;
            return (
              <button
                key={mult}
                type="button"
                disabled={spinning}
                onClick={() => applyMultPreset(mult)}
                className={`h-8 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#19f0a4]/20 border border-[#19f0a4]/45 text-[#19f0a4]'
                    : 'bg-[#161e21] border border-white/[0.05] text-[#8b9a9e] hover:text-white'
                }`}
              >
                x{mult}
              </button>
            );
          })}
        </div>

        {/* 3-Column Collectible NFT Grid (Cheapest Instant Ramen -> Priciest) */}
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
          {filteredCandidates.map((item) => {
            const mult = round2(item.price / Math.max(1, effectiveStake));
            return (
              <button
                key={item.id}
                type="button"
                disabled={spinning}
                onClick={() => handleSelectTarget(item)}
                className="text-left focus:outline-none cursor-pointer disabled:opacity-60"
              >
                <NftCollectibleTile item={item} mult={mult} active={item.id === target.id} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
