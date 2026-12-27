import {motion} from 'framer-motion';
import {useMemo, useState} from 'react';
import {Bomb, Star} from 'lucide-react';
import {formatStars, round2} from '../../store/useGameStore';
import {soundFX} from '../../utils/sound';
import {StarGlyph} from '../GiftIcon';

interface MineSlotGameProps {
  mode: 'mineslot' | 'pickaxe' | 'mines';
  balance: number;
  soundEnabled: boolean;
  rtpPct?: number;
  spendStars: (amount: number, title: string, subtitle: string) => boolean;
  creditWin: (amount: number, title: string, subtitle: string) => void;
  showToast: (text: string, tone?: 'emerald' | 'gold' | 'red') => void;
}

function calcMultiplier(mines: number, revealed: number, rtpPct = 94): number {
  if (revealed === 0) return 1;
  let prob = 1;
  for (let i = 0; i < revealed; i++) {
    prob *= (25 - mines - i) / (25 - i);
  }
  const safeRtp = Math.min(99, Math.max(50, rtpPct)) / 100;
  return round2(Math.max(1.03, safeRtp / prob));
}

export function MineSlotGame({
  mode,
  balance,
  soundEnabled,
  rtpPct = 94,
  spendStars,
  creditWin,
  showToast,
}: MineSlotGameProps) {
  const [bet, setBet] = useState(10);
  const [minesCount, setMinesCount] = useState(5);
  const [playing, setPlaying] = useState(false);
  const [revealed, setRevealed] = useState<number[]>([]);
  const [minePositions, setMinePositions] = useState<number[]>([]);
  const [boomIndex, setBoomIndex] = useState<number | null>(null);

  const currentMult = useMemo(() => calcMultiplier(minesCount, revealed.length, rtpPct), [minesCount, revealed.length, rtpPct]);
  const nextMult = useMemo(() => calcMultiplier(minesCount, revealed.length + 1, rtpPct), [minesCount, revealed.length, rtpPct]);
  const currentWin = revealed.length > 0 ? round2(bet * currentMult) : 0;
  const approxUsd = (bet * 0.015).toFixed(2);
  const title = mode === 'mineslot' ? 'MineSlot' : 'Мины';

  const startGame = () => {
    const stake = Math.max(10, Math.floor(bet));
    if (stake > balance) {
      showToast('Недостаточно Stars', 'red');
      return;
    }
    const ok = spendStars(stake, `Игровая ставка ${title}`, `${minesCount} мин на поле 5×5`);
    if (!ok) return;
    const pool = Array.from({length: 25}, (_, i) => i).sort(() => Math.random() - 0.5);
    setMinePositions(pool.slice(0, minesCount));
    setRevealed([]);
    setBoomIndex(null);
    setPlaying(true);
    soundFX.click(soundEnabled);
  };

  const revealTile = (idx: number) => {
    if (!playing || revealed.includes(idx)) return;
    if (minePositions.includes(idx)) {
      setBoomIndex(idx);
      setPlaying(false);
      soundFX.crash(soundEnabled);
      showToast('Мина! Раунд завершён', 'red');
      return;
    }
    const nextRevealed = [...revealed, idx];
    setRevealed(nextRevealed);
    soundFX.gem(soundEnabled);
    if (nextRevealed.length === 25 - minesCount) {
      const m = calcMultiplier(minesCount, nextRevealed.length);
      const payout = round2(bet * m);
      creditWin(payout, `Выигрыш ${title}`, `Полное поле · ${m.toFixed(2)}x`);
      setPlaying(false);
      soundFX.win(soundEnabled);
      showToast(`Джекпот! +${formatStars(payout)} Stars`, 'emerald');
    }
  };

  const cashout = () => {
    if (!playing || revealed.length === 0) return;
    const payout = round2(bet * currentMult);
    creditWin(payout, `Выигрыш ${title}`, `${revealed.length} открыто · ${currentMult.toFixed(2)}x`);
    setPlaying(false);
    soundFX.cashout(soundEnabled);
    showToast(`Забрали ${formatStars(payout)} Stars (${currentMult.toFixed(2)}x)`, 'emerald');
  };

  return (
    <div className="max-w-[460px] mx-auto space-y-3">
      {/* 5×5 Dark Obsidian Board matching reference screenshot */}
      <div className="rounded-3xl bg-[#0e1214] border border-white/[0.06] p-3.5 sm:p-4 space-y-3 shadow-2xl">
        <div className="grid grid-cols-5 gap-2">
          {Array.from({length: 25}, (_, i) => {
            const isOpen = revealed.includes(i);
            const isMine = minePositions.includes(i);
            const revealAll = !playing && minePositions.length > 0;
            const hitBoom = boomIndex === i;

            return (
              <motion.button
                key={i}
                type="button"
                whileTap={playing && !isOpen ? {scale: 0.9} : undefined}
                onClick={() => revealTile(i)}
                disabled={!playing && !revealAll}
                aria-label={`Клетка ${i + 1}`}
                className={`aspect-square rounded-[14px] border flex items-center justify-center transition-all cursor-pointer ${
                  hitBoom
                    ? 'bg-red-500/25 border-red-400 shadow-[0_0_16px_rgba(239,68,68,0.35)]'
                    : isOpen
                    ? 'bg-[#19f0a4]/18 border-[#19f0a4]/55 shadow-[0_0_14px_rgba(25,240,164,0.22)]'
                    : revealAll && isMine
                    ? 'bg-red-950/55 border-red-500/35 opacity-80'
                    : 'bg-[#1d2124] hover:bg-[#252b2f] border-white/[0.04]'
                }`}
              >
                {isOpen ? (
                  <Star className="w-6 h-6 text-[#19f0a4] fill-[#19f0a4]" />
                ) : revealAll && isMine ? (
                  <Bomb className={`w-6 h-6 ${hitBoom ? 'text-red-400' : 'text-red-400/75'}`} />
                ) : null}
              </motion.button>
            );
          })}
        </div>

        {/* Readout strip matching screenshot */}
        <div className="grid grid-cols-2 divide-x divide-white/[0.07] pt-2 pb-1 text-center">
          <div>
            <p className="text-[11px] font-semibold text-[#8b9a9e]">Множитель</p>
            <p className="text-lg font-extrabold text-white tabular-nums mt-0.5">
              {(revealed.length > 0 ? currentMult : playing ? nextMult : 1).toFixed(2)}x
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#8b9a9e]">Выигрыш</p>
            <p className="text-lg font-extrabold text-[#19f0a4] tabular-nums mt-0.5 flex items-center justify-center gap-1">
              <span>{formatStars(currentWin)}</span>
              <StarGlyph className="w-4 h-4 text-[#19f0a4]" />
            </p>
          </div>
        </div>
      </div>

      {/* Mine count selector: 1 / 3 / 5 / 10 / 24 */}
      <div className="rounded-3xl bg-[#0e1214] border border-white/[0.06] p-3.5 sm:p-4 space-y-2.5">
        <p className="text-xs font-semibold text-[#8b9a9e] text-center">Количество мин</p>
        <div className="grid grid-cols-5 gap-1.5">
          {[1, 3, 5, 10, 24].map((m) => (
            <button
              key={m}
              type="button"
              disabled={playing}
              onClick={() => setMinesCount(m)}
              className={`h-10 rounded-full text-sm font-extrabold tabular-nums transition-all cursor-pointer disabled:opacity-50 ${
                minesCount === m
                  ? 'bg-[#0ea5e9] text-white shadow-[0_0_16px_rgba(14,165,233,0.45)]'
                  : 'bg-[#1a1f22] hover:bg-[#23292d] text-[#cbd5e1]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Bet input & action button matching screenshot */}
      <div className="rounded-3xl bg-[#0e1214] border border-white/[0.06] p-3.5 sm:p-4 space-y-3">
        <p className="text-xs font-semibold text-[#8b9a9e] text-center">Введите сумму ставки</p>

        <div className="flex flex-col items-center">
          <div className="flex items-center justify-center gap-1.5">
            <StarGlyph className="w-4 h-4 text-white" />
            <input
              type="number"
              min={10}
              disabled={playing}
              value={bet}
              onChange={(e) => setBet(Math.max(10, Math.floor(Number(e.target.value) || 10)))}
              className="w-28 bg-transparent text-center text-2xl font-black text-white tabular-nums focus:outline-none"
            />
          </div>
          <span className="text-xs text-[#6f7e82] tabular-nums mt-0.5">≈ ${approxUsd}</span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={playing}
            onClick={() => setBet((b) => Math.max(10, b - 10))}
            className="h-10 rounded-full bg-[#1a1f22] hover:bg-[#23292d] text-xs font-bold text-white cursor-pointer disabled:opacity-45"
          >
            −10
          </button>
          <button
            type="button"
            disabled={playing}
            onClick={() => setBet((b) => Math.min(Math.max(10, Math.floor(balance)), b + 50))}
            className="h-10 rounded-full bg-[#1a1f22] hover:bg-[#23292d] text-xs font-bold text-white cursor-pointer disabled:opacity-45"
          >
            +50
          </button>
          <button
            type="button"
            disabled={playing}
            onClick={() => setBet(Math.max(10, Math.floor(balance)))}
            className="h-10 rounded-full bg-[#1a1f22] hover:bg-[#23292d] text-xs font-bold text-white cursor-pointer disabled:opacity-45"
          >
            MAX
          </button>
        </div>

        {playing ? (
          <button
            type="button"
            disabled={revealed.length === 0}
            onClick={cashout}
            className="btn-shimmer w-full h-12 rounded-full bg-gradient-to-r from-[#19f0a4] to-[#10b981] text-[#05291c] font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {revealed.length > 0 ? (
              <>
                <span>Забрать {formatStars(currentWin)}</span>
                <StarGlyph className="w-4 h-4" />
              </>
            ) : (
              <span>Откройте первую клетку</span>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={startGame}
            className="btn-shimmer w-full h-12 rounded-full bg-[#0ea5e9] hover:bg-[#38bdf8] text-white font-extrabold text-sm flex items-center justify-center gap-1.5 shadow-[0_6px_22px_rgba(14,165,233,0.35)] cursor-pointer"
          >
            <span>Начать игру {formatStars(bet)}</span>
            <StarGlyph className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
