import {useMemo, useState} from 'react';
import {Lock, ShieldAlert} from 'lucide-react';
import {CASES, GIFT_BY_ID, RARITY_STYLES} from '../data/catalog';
import {formatStars} from '../store/useGameStore';
import type {CaseDefinition, GiftDefinition, LiveDropItem} from '../types/app';
import {soundFX} from '../utils/sound';
import {GiftIcon, StarGlyph} from './GiftIcon';
import {LiveDropsStrip} from './LiveDropsStrip';
import {ModalShell} from './Modals';

interface CasesViewProps {
  balance: number;
  liveDrops: LiveDropItem[];
  disabledCases: string[];
  lastDailyCaseAt: number;
  soundEnabled: boolean;
  selectedCaseId: string | null;
  onSelectCase: (id: string | null) => void;
  spendStars: (amount: number, title: string, subtitle: string) => boolean;
  creditWin: (amount: number, title: string, subtitle: string, type: 'sell') => void;
  addGiftToInventory: (gift: GiftDefinition, sourceCaseId?: string) => void;
  markDailyCaseOpened: () => void;
  rollGiftFromCase: (pool: Array<{giftId: string; weight: number}>) => GiftDefinition;
  showToast: (text: string, tone?: 'emerald' | 'gold' | 'red') => void;
}

export function CasesView({
  balance,
  liveDrops,
  disabledCases,
  lastDailyCaseAt,
  soundEnabled,
  selectedCaseId,
  onSelectCase,
  spendStars,
  creditWin,
  addGiftToInventory,
  markDailyCaseOpened,
  rollGiftFromCase,
  showToast,
}: CasesViewProps) {
  const [reel, setReel] = useState<GiftDefinition[]>([]);
  const [spinning, setSpinning] = useState(false);
  const [offsetPx, setOffsetPx] = useState(0);
  const [wonGift, setWonGift] = useState<GiftDefinition | null>(null);

  const activeCase: CaseDefinition | undefined = useMemo(
    () => CASES.find((c) => c.id === selectedCaseId),
    [selectedCaseId]
  );

  const dailyReady = Date.now() - lastDailyCaseAt > 1000 * 60 * 60 * 12;

  const openCase = (c: CaseDefinition) => {
    if (spinning) return;
    if (disabledCases.includes(c.id)) {
      showToast('Кейс временно на техработах', 'red');
      return;
    }
    if (c.id === 'nft' && !dailyReady) {
      showToast('Бесплатный NFT-кейс доступен раз в 12 часов', 'gold');
      return;
    }
    if (c.price > 0) {
      if (c.price > balance) {
        showToast('Недостаточно Stars — пополните баланс', 'red');
        return;
      }
      if (!spendStars(c.price, 'Открытие кейса', c.name)) return;
    } else if (c.id === 'nft') {
      markDailyCaseOpened();
    }

    const winner = rollGiftFromCase(c.dropPool);
    const items: GiftDefinition[] = Array.from({length: 36}, (_, idx) => {
      if (idx === 28) return winner;
      return rollGiftFromCase(c.dropPool);
    });
    setReel(items);
    setOffsetPx(0);
    setSpinning(true);
    setWonGift(null);
    soundFX.click(soundEnabled);

    const cardStep = 128; // 116px card + 12px gap
    const targetShift = 28 * cardStep - 120 + (Math.random() * 44 - 22);

    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setOffsetPx(targetShift);
      });
    });

    window.setTimeout(() => {
      setSpinning(false);
      setWonGift(winner);
      soundFX.win(soundEnabled);
    }, 3600);
  };

  if (!activeCase) {
    return (
      <div className="space-y-4">
        <LiveDropsStrip drops={liveDrops} />

        <div className="flex items-center justify-between">
          <h1 className="text-lg font-extrabold text-white">Кейсы</h1>
          <span className="text-xs text-[#8b95a5]">{CASES.length} коллекций</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {CASES.map((c) => {
            const isDailyLocked = c.id === 'nft' && !dailyReady;
            const isDisabled = disabledCases.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  if (isDisabled) {
                    showToast('Кейс временно на техработах', 'red');
                    return;
                  }
                  onSelectCase(c.id);
                }}
                className={`group relative rounded-2xl bg-[#13171d] border border-white/[0.08] overflow-hidden text-left flex flex-col transition-colors cursor-pointer ${
                  isDisabled ? 'opacity-65' : 'hover:border-white/[0.18] active:scale-[0.98]'
                }`}
              >
                <div className="relative aspect-square bg-[#0b0d11] overflow-hidden flex items-center justify-center">
                  <img
                    src={c.image}
                    alt={c.name}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover transition-transform duration-300 ${
                      isDisabled ? 'grayscale-[0.65] blur-[1px]' : 'group-hover:scale-[1.03]'
                    } ${c.imageZoom ? (isDisabled ? 'scale-[1.18]' : 'scale-[1.18] group-hover:scale-[1.22]') : ''}`}
                  />
                  {isDisabled && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex flex-col items-center justify-center gap-1.5 z-10">
                      <span className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-amber-300">
                        <Lock className="w-4 h-4" />
                      </span>
                      <span className="text-xs font-bold text-white">Техработы</span>
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#13171d] to-transparent" />
                </div>

                <div className="p-3.5 pt-1 flex flex-col gap-2.5 flex-1">
                  <div>
                    <h2 className="text-sm sm:text-base font-bold text-white leading-snug">
                      {c.name}
                    </h2>
                    <p className="text-xs text-[#8b95a5] mt-0.5">{c.subtitle}</p>
                  </div>
                  <div
                    className={`mt-auto h-9 rounded-xl flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold tabular-nums border ${
                      c.price === 0
                        ? isDailyLocked
                          ? 'bg-[#191f28] border-white/[0.06] text-[#8b95a5]'
                          : 'bg-[#16d88e]/12 border-[#16d88e]/25 text-[#16d88e]'
                        : 'bg-[#191f28] border-white/[0.08] text-white'
                    }`}
                  >
                    {isDisabled ? (
                      <span className="text-amber-300 text-xs">Отключён</span>
                    ) : c.freeLabel ? (
                      <span>{isDailyLocked ? 'Открыт' : c.freeLabel}</span>
                    ) : (
                      <>
                        <StarGlyph className="w-3.5 h-3.5 text-[#f5b935]" />
                        <span>{formatStars(c.price)}</span>
                      </>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const sortedContents = [...activeCase.dropPool]
    .map((d) => ({gift: GIFT_BY_ID[d.giftId], weight: d.weight}))
    .filter((x) => Boolean(x.gift))
    .sort((a, b) => b.gift.price - a.gift.price);

  return (
    <div className="space-y-4">
      {/* Top showcase & Roulette */}
      <div className="rounded-2xl bg-[#13171d] border border-white/[0.08] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="w-28 h-28 rounded-xl overflow-hidden bg-[#0b0d11] border border-white/[0.07] shrink-0">
            <img
              src={activeCase.image}
              alt={activeCase.name}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${activeCase.imageZoom ? 'scale-[1.18]' : ''}`}
            />
          </div>
          <div className="text-center sm:text-left flex-1">
            <h1 className="text-xl font-extrabold text-white">{activeCase.name}</h1>
            <p className="text-sm text-[#8b95a5] mt-0.5">{activeCase.subtitle}</p>
            <button
              type="button"
              disabled={spinning}
              onClick={() => openCase(activeCase)}
              className="mt-3 h-11 px-6 rounded-xl emerald-cta font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {spinning ? (
                <span>Открываем...</span>
              ) : activeCase.price === 0 ? (
                <span>{activeCase.id === 'nft' && !dailyReady ? 'Ожидайте 12 ч' : 'Открыть бесплатно'}</span>
              ) : (
                <>
                  <StarGlyph className="w-4 h-4" />
                  <span>Открыть за {formatStars(activeCase.price)} Stars</span>
                </>
              )}
            </button>
          </div>
        </div>

        {activeCase.id === 'nft' && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-400/25 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-200">
            <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Чтобы <strong>вывести</strong> NFT-подарок из бесплатного кейса, нужно пригласить друга с <strong>Telegram Premium</strong>, у которого в профиле Telegram уже есть NFT-подарок.
            </p>
          </div>
        )}

        {/* Horizontal Roulette Reel */}
        {reel.length > 0 && (
          <div className="relative h-36 rounded-xl bg-[#0b0d11] border border-white/[0.08] overflow-hidden flex items-center">
            <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px] bg-[#16d88e] z-10" />
            <div
              className="flex items-center gap-3 pl-[50%]"
              style={{
                transform: `translateX(-${offsetPx}px)`,
                transition: spinning ? 'transform 3.5s cubic-bezier(0.08, 0.85, 0.14, 1)' : 'none',
              }}
            >
              {reel.map((gift, idx) => {
                const st = RARITY_STYLES[gift.rarity];
                return (
                  <div
                    key={`${gift.id}-${idx}`}
                    className={`w-[116px] h-[112px] shrink-0 rounded-2xl bg-gradient-to-b ${st.cardBg} border ${st.border} flex flex-col items-center justify-center gap-1 p-2`}
                  >
                    <GiftIcon name={gift.icon} className="w-14 h-14" />
                    <span className="text-[11px] font-bold text-[#f5b935] tabular-nums flex items-center gap-0.5">
                      <StarGlyph className="w-3 h-3" />
                      {formatStars(gift.price)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Case Contents Grid matching Screenshot 5 */}
      <div>
        <h2 className="text-lg font-extrabold text-white mb-3">Содержимое кейса</h2>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5 sm:gap-3">
          {sortedContents.map(({gift}) => {
            const st = RARITY_STYLES[gift.rarity];
            return (
              <div
                key={gift.id}
                className={`rounded-2xl bg-gradient-to-b ${st.cardBg} border ${st.border} p-3 flex flex-col items-center justify-between gap-2 text-center`}
              >
                <GiftIcon name={gift.icon} className="w-16 h-16 drop-shadow-md" />
                <div className="w-full">
                  <p className="text-[11px] font-semibold text-white/90 truncate">{gift.name}</p>
                  <p className="text-xs font-extrabold text-[#f5b935] tabular-nums flex items-center justify-center gap-0.5 mt-0.5">
                    <StarGlyph className="w-3 h-3" />
                    {formatStars(gift.price)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Win Modal */}
      {wonGift && (
        <ModalShell title="Вы выиграли подарок!" onClose={() => {
          addGiftToInventory(wonGift, activeCase.id);
          setWonGift(null);
          showToast(`${wonGift.name} добавлен в инвентарь`, 'emerald');
        }}>
          <div className={`rounded-2xl bg-gradient-to-b ${RARITY_STYLES[wonGift.rarity].cardBg} border ${RARITY_STYLES[wonGift.rarity].border} p-6 flex flex-col items-center text-center gap-3`}>
            <GiftIcon name={wonGift.icon} className="w-24 h-24" />
            <p className="text-xl font-extrabold text-white">{wonGift.name}</p>
            <p className="text-sm font-bold text-[#f5b935] tabular-nums flex items-center gap-1">
              <StarGlyph className="w-4 h-4" />
              {formatStars(wonGift.price)} Stars
            </p>
          </div>
          {activeCase.id === 'nft' && (
            <p className="text-[11px] text-amber-200/90 bg-amber-500/10 border border-amber-400/25 rounded-xl p-3 mt-3 leading-relaxed">
              Для вывода этого NFT-подарка потребуется пригласить друга с Telegram Premium и NFT в профиле.
            </p>
          )}
          <div className="grid grid-cols-2 gap-2.5 mt-4">
            <button
              type="button"
              onClick={() => {
                creditWin(wonGift.price, 'Продажа подарка', `Из кейса ${activeCase.name}`, 'sell');
                setWonGift(null);
                showToast(`Продано за +${formatStars(wonGift.price)} Stars`, 'gold');
              }}
              className="h-11 rounded-xl bg-[#191f28] hover:bg-[#232b37] border border-white/[0.08] text-sm font-bold text-white cursor-pointer"
            >
              Продать ({formatStars(wonGift.price)})
            </button>
            <button
              type="button"
              onClick={() => {
                addGiftToInventory(wonGift, activeCase.id);
                setWonGift(null);
                showToast(`${wonGift.name} сохранён в «Мои подарки»`, 'emerald');
              }}
              className="h-11 rounded-xl emerald-cta text-sm font-extrabold cursor-pointer"
            >
              Забрать в профиль
            </button>
          </div>
        </ModalShell>
      )}
    </div>
  );
}
