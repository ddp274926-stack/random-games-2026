import {useMemo, useState} from 'react';
import {Lock, ShieldAlert} from 'lucide-react';
import {CASES, GIFT_BY_ID, RARITY_STYLES} from '../data/catalog';
import {formatStars} from '../store/useGameStore';
import type {CaseDefinition, GiftDefinition} from '../types/app';
import {soundFX} from '../utils/sound';
import {GiftIcon, StarGlyph} from './GiftIcon';
import {ModalShell} from './Modals';

interface CasesViewProps {
  balance: number;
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
    if ((c.id === 'nft' || c.id === 'free') && !dailyReady) {
      showToast(c.id === 'nft' ? 'Бесплатный NFT-кейс доступен раз в 12 часов' : 'Бесплатный кейс доступен раз в 24 часа', 'gold');
      return;
    }
    if (c.price > 0) {
      if (c.price > balance) {
        showToast('Недостаточно Stars — пополните баланс', 'red');
        return;
      }
      if (!spendStars(c.price, 'Открытие кейса', c.name)) return;
    } else {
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
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {CASES.map((c) => {
            const isDailyLocked = (c.id === 'nft' || c.id === 'free') && !dailyReady;
            const isDisabled = disabledCases.includes(c.id);
            const isSeasonalGlow = c.id === 'newyear' || c.id === 'snowball';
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
                className={`group relative rounded-[24px] bg-[#0e1316] overflow-hidden text-left flex flex-col transition-all cursor-pointer ${
                  isSeasonalGlow
                    ? 'border border-[#e2f2ff]/30 shadow-[0_0_24px_-10px_rgba(200,235,255,0.28)]'
                    : 'border border-white/[0.07]'
                } ${
                  isDisabled ? 'opacity-65' : 'hover:border-white/[0.22] hover:-translate-y-0.5'
                }`}
              >
                <div className="relative aspect-[1/0.92] bg-[#040608] overflow-hidden flex items-center justify-center">
                  <img
                    src={c.image}
                    alt={c.name}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover transition-transform duration-300 ${
                      isDisabled ? 'grayscale-[0.65] blur-[1px]' : 'group-hover:scale-105'
                    } ${c.imageZoom ? (isDisabled ? 'scale-[1.18]' : 'scale-[1.18] group-hover:scale-[1.24]') : ''}`}
                  />
                  {isDisabled && (
                    <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px] flex flex-col items-center justify-center gap-1.5 z-10">
                      <span className="w-10 h-10 rounded-full bg-white/12 border border-white/20 flex items-center justify-center text-amber-300">
                        <Lock className="w-4 h-4" />
                      </span>
                      <span className="text-xs font-extrabold text-white">Техработы</span>
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0e1316] via-[#0e1316]/65 to-transparent" />
                </div>

                <div className="px-3.5 pb-3.5 pt-1 flex flex-col gap-2.5 flex-1">
                  <div>
                    <h2 className="text-[15px] sm:text-base font-extrabold text-white leading-snug truncate">
                      {c.id === 'newyear' ? '🎄 ' : c.id === 'snowball' ? '❄️ ' : ''}
                      {c.name}
                    </h2>
                    <p className="text-xs text-[#8b9a9e] mt-0.5 truncate">
                      {c.id === 'nft' ? 'Внутри только NFT' : c.subtitle}
                    </p>
                  </div>
                  <div
                    className={`mt-auto h-10 rounded-xl flex items-center justify-center gap-1.5 text-sm font-extrabold tabular-nums transition-colors ${
                      c.price === 0
                        ? isDailyLocked
                          ? 'bg-white/[0.06] text-[#8b9a9e]'
                          : 'bg-white/[0.12] group-hover:bg-white/[0.18] text-white'
                        : 'bg-white/[0.09] group-hover:bg-white/[0.15] text-white'
                    }`}
                  >
                    {isDisabled ? (
                      <span className="text-amber-300 text-xs">Отключён</span>
                    ) : c.id === 'nft' ? (
                      <span>{isDailyLocked ? 'Ожидайте 12 ч' : 'Бесплатно'}</span>
                    ) : c.freeLabel ? (
                      <span>{isDailyLocked ? 'Открыт' : '★ 0'}</span>
                    ) : (
                      <>
                        <StarGlyph className="w-3.5 h-3.5 text-white" />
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
    <div className="space-y-5">
      {/* Top showcase & Roulette */}
      <div className="rounded-3xl bg-[#0e1315] border border-white/[0.08] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="w-28 h-28 rounded-2xl overflow-hidden bg-[#050809] shrink-0">
            <img
              src={activeCase.image}
              alt={activeCase.name}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${activeCase.imageZoom ? 'scale-[1.18]' : ''}`}
            />
          </div>
          <div className="text-center sm:text-left flex-1">
            <h1 className="text-xl font-extrabold text-white">{activeCase.name}</h1>
            <p className="text-sm text-[#8b9a9e] mt-0.5">{activeCase.subtitle}</p>
            <button
              type="button"
              disabled={spinning}
              onClick={() => openCase(activeCase)}
              className="mt-3 h-12 px-7 rounded-2xl emerald-cta font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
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
          <div className="rounded-2xl bg-amber-500/10 border border-amber-400/25 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-200">
            <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Чтобы <strong>вывести</strong> NFT-подарок из бесплатного кейса, нужно пригласить друга с <strong>Telegram Premium</strong>, у которого в профиле Telegram уже есть NFT-подарок.
            </p>
          </div>
        )}

        {/* Horizontal Roulette Reel */}
        {reel.length > 0 && (
          <div className="relative h-36 rounded-2xl bg-[#070a0b] border border-white/[0.08] overflow-hidden flex items-center">
            <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px] bg-[#19f0a4] z-10 shadow-[0_0_12px_#19f0a4]" />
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
          <div className={`rounded-3xl bg-gradient-to-b ${RARITY_STYLES[wonGift.rarity].cardBg} border ${RARITY_STYLES[wonGift.rarity].border} p-6 flex flex-col items-center text-center gap-3`}>
            <GiftIcon name={wonGift.icon} className="w-28 h-28 drop-shadow-xl" />
            <p className="text-xl font-extrabold text-white">{wonGift.name}</p>
            <p className="text-sm font-bold text-[#f5b935] tabular-nums flex items-center gap-1">
              <StarGlyph className="w-4 h-4" />
              {formatStars(wonGift.price)} Stars
            </p>
          </div>
          {activeCase.id === 'nft' && (
            <p className="text-[11px] text-amber-200/90 bg-amber-500/10 border border-amber-400/25 rounded-2xl p-3 mt-3 leading-relaxed">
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
              className="h-12 rounded-2xl bg-[#181f22] hover:bg-[#232d31] text-sm font-bold text-white cursor-pointer"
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
              className="h-12 rounded-2xl emerald-cta text-sm font-extrabold cursor-pointer"
            >
              Забрать в профиль
            </button>
          </div>
        </ModalShell>
      )}
    </div>
  );
}
