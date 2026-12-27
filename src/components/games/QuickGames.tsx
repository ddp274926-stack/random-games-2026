import {useState} from 'react';
import {formatStars, round2} from '../../store/useGameStore';
import {soundFX} from '../../utils/sound';
import {GiftIcon, StarGlyph} from '../GiftIcon';
import {type MiniGameProps} from './UfcGame';

export {UfcGame} from './UfcGame';
export {PvpWheelGame} from './PvpGame';

export function CupsGame({balance, soundEnabled, spendStars, creditWin, showToast}: MiniGameProps) {
  const [bet, setBet] = useState(50);
  const [playing, setPlaying] = useState(false);
  const [ballIdx, setBallIdx] = useState<number | null>(null);
  const [picked, setPicked] = useState<number | null>(null);

  const start = () => {
    if (bet > balance) {
      showToast('Недостаточно Stars', 'red');
      return;
    }
    if (!spendStars(bet, 'Игра Кепка', 'Угадайте кепку с призом')) return;
    setBallIdx(Math.floor(Math.random() * 3));
    setPicked(null);
    setPlaying(true);
    soundFX.click(soundEnabled);
  };

  const pick = (i: number) => {
    if (!playing || ballIdx === null) return;
    setPicked(i);
    setPlaying(false);
    if (i === ballIdx) {
      const payout = round2(bet * 2.8);
      creditWin(payout, 'Выигрыш Кепка', 'Точный выбор · 2.8x');
      soundFX.win(soundEnabled);
      showToast(`Нашли приз! +${formatStars(payout)} Stars`, 'emerald');
    } else {
      soundFX.crash(soundEnabled);
      showToast('Пусто! Приз был под другой кепкой', 'red');
    }
  };

  return (
    <div className="rounded-3xl bg-[#121719] border border-white/[0.07] p-5 space-y-5 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">Кепка (x2.8)</h2>
        <span className="text-xs text-[#8b9a9e]">1 из 3 · приз внутри</span>
      </div>

      <div className="grid grid-cols-3 gap-3 py-4">
        {[0, 1, 2].map((i) => {
          const reveal = picked !== null && ballIdx === i;
          return (
            <button
              key={i}
              type="button"
              onClick={() => pick(i)}
              disabled={!playing}
              className={`h-32 rounded-3xl border flex flex-col items-center justify-center gap-2 transition-all cursor-pointer ${
                reveal
                  ? 'bg-[#19f0a4]/20 border-[#19f0a4]'
                  : picked === i
                  ? 'bg-red-500/20 border-red-400'
                  : 'bg-[#181f22] hover:bg-[#222c30] border-white/[0.08]'
              }`}
            >
              {reveal ? (
                <StarGlyph className="w-10 h-10 text-[#f5b935]" />
              ) : (
                <GiftIcon name="cap" className="w-16 h-16" />
              )}
              <span className="text-xs font-bold text-[#8b9a9e]">
                {reveal ? 'Приз!' : picked === i ? 'Пусто' : `Кепка ${i + 1}`}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-4 gap-2">
        {[25, 50, 100, 200].map((v) => (
          <button
            key={v}
            type="button"
            disabled={playing}
            onClick={() => setBet(v)}
            className={`h-10 rounded-xl text-xs font-bold cursor-pointer ${
              bet === v ? 'bg-[#19f0a4]/20 text-[#19f0a4] border border-[#19f0a4]/35' : 'bg-[#181f22] text-white'
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      <button
        type="button"
        disabled={playing}
        onClick={start}
        className="w-full h-13 rounded-2xl emerald-cta font-extrabold text-sm cursor-pointer disabled:opacity-60"
      >
        {playing ? 'Выберите одну из кепок' : `Играть за ${formatStars(bet)} Stars`}
      </button>
    </div>
  );
}

export function ChanceGame({balance, soundEnabled, rtpPct = 96, spendStars, creditWin, showToast}: MiniGameProps & {rtpPct?: number}) {
  const [bet, setBet] = useState(50);
  const [chance, setChance] = useState(40);
  const [roll, setRoll] = useState<number | null>(null);

  const safeRtp = Math.min(99, Math.max(50, Number(rtpPct) || 96));
  const mult = round2(safeRtp / chance);

  const play = () => {
    if (bet > balance) {
      showToast('Недостаточно Stars', 'red');
      return;
    }
    if (!spendStars(bet, 'Шанс', `Цель ≤ ${chance}%`)) return;
    const r = round2(Math.random() * 100);
    setRoll(r);
    if (r <= chance) {
      const payout = round2(bet * mult);
      creditWin(payout, 'Выигрыш Шанс', `Выпало ${r.toFixed(1)} · ${mult}x`);
      soundFX.win(soundEnabled);
      showToast(`Выпало ${r.toFixed(1)}! +${formatStars(payout)} Stars`, 'emerald');
    } else {
      soundFX.crash(soundEnabled);
      showToast(`Выпало ${r.toFixed(1)} — мимо`, 'red');
    }
  };

  return (
    <div className="rounded-3xl bg-[#121719] border border-white/[0.07] p-5 space-y-5 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">Шанс x{mult.toFixed(2)}</h2>
        <span className="text-sm font-bold text-[#19f0a4] tabular-nums">{chance}% победа</span>
      </div>

      <div className="rounded-2xl bg-[#181f22] p-5 text-center">
        <p className="font-display text-4xl font-extrabold text-white tabular-nums">
          {roll !== null ? roll.toFixed(2) : '—'}
        </p>
        <p className="text-xs text-[#8b9a9e] mt-1">Нужно число от 0.00 до {chance.toFixed(2)}</p>
      </div>

      <input
        type="range"
        min={5}
        max={85}
        value={chance}
        onChange={(e) => setChance(Number(e.target.value))}
        className="w-full accent-[#19f0a4] cursor-pointer"
        aria-label="Шанс победы"
      />

      <div className="grid grid-cols-4 gap-2">
        {[25, 50, 100, 250].map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setBet(v)}
            className={`h-10 rounded-xl text-xs font-bold cursor-pointer ${
              bet === v ? 'bg-[#19f0a4]/20 text-[#19f0a4] border border-[#19f0a4]/35' : 'bg-[#181f22] text-white'
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      <button type="button" onClick={play} className="w-full h-13 rounded-2xl emerald-cta font-extrabold text-sm cursor-pointer">
        Крутить (выигрыш {formatStars(round2(bet * mult))} Stars)
      </button>
    </div>
  );
}

const SLOT_SYMBOLS = ['⭐', '💎', '🎁', '🍀', '🔥'];

export function Slots3x3Game({balance, soundEnabled, spendStars, creditWin, showToast}: MiniGameProps) {
  const [bet, setBet] = useState(50);
  const [grid, setGrid] = useState<string[]>(['⭐', '💎', '🎁', '🍀', '⭐', '🔥', '🎁', '💎', '⭐']);
  const [spinning, setSpinning] = useState(false);

  const spin = () => {
    if (spinning) return;
    if (bet > balance) {
      showToast('Недостаточно Stars', 'red');
      return;
    }
    if (!spendStars(bet, 'Звёзды 3×3', 'Спин слота')) return;
    setSpinning(true);
    soundFX.click(soundEnabled);

    let frames = 0;
    const iv = window.setInterval(() => {
      frames += 1;
      const next = Array.from({length: 9}, () => SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)]);
      setGrid(next);
      if (frames >= 9) {
        window.clearInterval(iv);
        setSpinning(false);
        // Check rows and main diagonals
        const lines = [
          [0, 1, 2],
          [3, 4, 5],
          [6, 7, 8],
          [0, 4, 8],
          [2, 4, 6],
        ];
        const wins = lines.filter(([a, b, c]) => next[a] === next[b] && next[b] === next[c]).length;
        if (wins > 0) {
          const mult = wins >= 2 ? 6 : 3.2;
          const payout = round2(bet * mult);
          creditWin(payout, 'Выигрыш Звёзды 3×3', `Линий: ${wins} · ${mult}x`);
          soundFX.win(soundEnabled);
          showToast(`Совпадение! +${formatStars(payout)} Stars`, 'emerald');
        } else {
          soundFX.crash(soundEnabled);
          showToast('Мимо — попробуйте ещё спин', 'red');
        }
      }
    }, 80);
  };

  return (
    <div className="rounded-3xl bg-[#121719] border border-white/[0.07] p-5 space-y-5 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">Звёзды 3×3</h2>
        <span className="text-xs text-[#8b9a9e]">3 в ряд = x3.2</span>
      </div>

      <div className="grid grid-cols-3 gap-2.5 max-w-[300px] mx-auto">
        {grid.map((sym, i) => (
          <div
            key={i}
            className="aspect-square rounded-2xl bg-[#181f22] border border-white/[0.08] flex items-center justify-center text-3xl"
          >
            {sym}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-4 gap-2">
        {[25, 50, 100, 200].map((v) => (
          <button
            key={v}
            type="button"
            disabled={spinning}
            onClick={() => setBet(v)}
            className={`h-10 rounded-xl text-xs font-bold cursor-pointer ${
              bet === v ? 'bg-[#19f0a4]/20 text-[#19f0a4] border border-[#19f0a4]/35' : 'bg-[#181f22] text-white'
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      <button
        type="button"
        disabled={spinning}
        onClick={spin}
        className="w-full h-13 rounded-2xl emerald-cta font-extrabold text-sm cursor-pointer disabled:opacity-60"
      >
        {spinning ? 'Вращаем...' : `Крутить за ${formatStars(bet)} Stars`}
      </button>
    </div>
  );
}
