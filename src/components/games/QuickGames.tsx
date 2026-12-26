import {useState} from 'react';
import {Swords} from 'lucide-react';
import {formatStars, round2} from '../../store/useGameStore';
import {soundFX} from '../../utils/sound';
import {GiftIcon, StarGlyph} from '../GiftIcon';

interface MiniGameProps {
  balance: number;
  soundEnabled: boolean;
  spendStars: (amount: number, title: string, subtitle: string) => boolean;
  creditWin: (amount: number, title: string, subtitle: string) => void;
  showToast: (text: string, tone?: 'emerald' | 'gold' | 'red') => void;
}

export function UfcGame({balance, soundEnabled, spendStars, creditWin, showToast}: MiniGameProps) {
  const [bet, setBet] = useState(50);
  const [corner, setCorner] = useState<'red' | 'blue'>('red');
  const [fighting, setFighting] = useState(false);
  const [result, setResult] = useState<'red' | 'blue' | null>(null);
  const [power, setPower] = useState(50);

  const fight = () => {
    if (fighting) return;
    if (bet > balance) {
      showToast('Недостаточно Stars', 'red');
      return;
    }
    if (!spendStars(bet, 'Ставка UFC Дуэль', corner === 'red' ? 'Красный угол' : 'Синий угол')) return;
    setFighting(true);
    setResult(null);
    soundFX.click(soundEnabled);

    let tick = 0;
    const iv = window.setInterval(() => {
      tick += 1;
      setPower(25 + Math.random() * 50);
      if (tick >= 10) {
        window.clearInterval(iv);
        const winner: 'red' | 'blue' = Math.random() < 0.49 ? 'red' : 'blue';
        setPower(winner === 'red' ? 84 : 16);
        setResult(winner);
        setFighting(false);
        if (winner === corner) {
          const payout = round2(bet * 1.92);
          creditWin(payout, 'Победа UFC Дуэль', 'Коэф. 1.92x');
          soundFX.win(soundEnabled);
          showToast(`Нокаут! +${formatStars(payout)} Stars`, 'emerald');
        } else {
          soundFX.crash(soundEnabled);
          showToast('Соперник победил в этом раунде', 'red');
        }
      }
    }, 150);
  };

  return (
    <div className="rounded-3xl bg-[#121719] border border-white/[0.07] p-5 space-y-5 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Swords className="w-5 h-5 text-rose-400" />
          UFC Дуэль
        </h2>
        <span className="text-xs font-bold text-[#8b9a9e]">Коэф. 1.92x</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setCorner('red')}
          className={`rounded-2xl p-4 border text-center transition-all cursor-pointer ${
            corner === 'red' ? 'bg-rose-500/20 border-rose-400' : 'bg-[#181f22] border-white/[0.07]'
          }`}
        >
          <p className="text-2xl mb-1">🥊</p>
          <p className="text-sm font-bold text-white">Красный угол</p>
          <p className="text-xs text-rose-300 mt-0.5">1.92x</p>
        </button>
        <button
          type="button"
          onClick={() => setCorner('blue')}
          className={`rounded-2xl p-4 border text-center transition-all cursor-pointer ${
            corner === 'blue' ? 'bg-sky-500/20 border-sky-400' : 'bg-[#181f22] border-white/[0.07]'
          }`}
        >
          <p className="text-2xl mb-1">🥋</p>
          <p className="text-sm font-bold text-white">Синий угол</p>
          <p className="text-xs text-sky-300 mt-0.5">1.92x</p>
        </button>
      </div>

      <div className="space-y-1.5">
        <div className="h-3 rounded-full bg-sky-500/40 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-rose-500 to-rose-400 transition-all duration-150"
            style={{width: `${power}%`}}
          />
        </div>
        <div className="flex justify-between text-xs text-[#8b9a9e]">
          <span>Красный</span>
          <span>{result ? (result === 'red' ? 'Победа красного' : 'Победа синего') : fighting ? 'Бой идёт...' : 'Готово к бою'}</span>
          <span>Синий</span>
        </div>
      </div>

      <div className="flex gap-2">
        {[25, 50, 100, 250].map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setBet(v)}
            className={`flex-1 h-10 rounded-xl text-xs font-bold cursor-pointer ${
              bet === v ? 'bg-[#19f0a4]/20 text-[#19f0a4] border border-[#19f0a4]/35' : 'bg-[#181f22] text-white'
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      <button
        type="button"
        disabled={fighting}
        onClick={fight}
        className="w-full h-13 rounded-2xl emerald-cta font-extrabold text-sm cursor-pointer disabled:opacity-60"
      >
        {fighting ? 'Идёт поединок...' : `Сделать ставку ${formatStars(bet)} Stars`}
      </button>
    </div>
  );
}

export function PvpWheelGame({balance, soundEnabled, spendStars, creditWin, showToast}: MiniGameProps) {
  const [bet, setBet] = useState(100);
  const [spinning, setSpinning] = useState(false);
  const [rot, setRot] = useState(0);

  const bank = 420 + bet;
  const myChance = round2((bet / bank) * 100);

  const spin = () => {
    if (spinning) return;
    if (bet > balance) {
      showToast('Недостаточно Stars', 'red');
      return;
    }
    if (!spendStars(bet, 'PVP Банк', `Шанс ${myChance}%`)) return;
    setSpinning(true);
    soundFX.click(soundEnabled);

    const win = Math.random() * 100 <= myChance;
    const deg = win ? 20 + Math.random() * (myChance * 3.2) : myChance * 3.6 + 20 + Math.random() * 140;
    setRot((r) => r + 1440 + deg);

    window.setTimeout(() => {
      setSpinning(false);
      if (win) {
        creditWin(bank, 'Победа PVP Банк', `Весь банк ${formatStars(bank)} Stars`);
        soundFX.win(soundEnabled);
        showToast(`Вы забрали весь банк: +${formatStars(bank)} Stars!`, 'emerald');
      } else {
        soundFX.crash(soundEnabled);
        showToast('Банк достался другому участнику', 'red');
      }
    }, 2400);
  };

  return (
    <div className="rounded-3xl bg-[#121719] border border-white/[0.07] p-5 space-y-5 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white">PVP Рулетка</h2>
        <span className="text-sm font-extrabold text-[#19f0a4] tabular-nums">Банк: {formatStars(bank)} Stars</span>
      </div>

      <div className="flex justify-center">
        <div className="relative w-52 h-52 flex items-center justify-center">
          <div
            className="w-full h-full rounded-full border-4 border-white/10 transition-transform"
            style={{
              background: `conic-gradient(#19f0a4 0% ${myChance}%, #3b82f6 ${myChance}% ${Math.min(100, myChance + 35)}%, #a855f7 ${Math.min(100, myChance + 35)}% ${Math.min(100, myChance + 68)}%, #f59e0b ${Math.min(100, myChance + 68)}% 100%)`,
              transform: `rotate(${rot}deg)`,
              transitionDuration: spinning ? '2300ms' : '0ms',
              transitionTimingFunction: 'cubic-bezier(0.12, 0.85, 0.16, 1)',
            }}
          />
          <div className="absolute -top-2 w-0 h-0 border-l-[9px] border-r-[9px] border-t-[16px] border-l-transparent border-r-transparent border-t-white" />
          <div className="absolute inset-10 rounded-full bg-[#121719] flex flex-col items-center justify-center">
            <span className="text-2xl font-extrabold text-white tabular-nums">{myChance}%</span>
            <span className="text-[11px] text-[#8b9a9e]">ваш шанс</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {[50, 100, 250, 500].map((v) => (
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

      <button
        type="button"
        disabled={spinning}
        onClick={spin}
        className="w-full h-13 rounded-2xl emerald-cta font-extrabold text-sm cursor-pointer disabled:opacity-60"
      >
        {spinning ? 'Определяем победителя...' : `Внести ${formatStars(bet)} Stars в банк`}
      </button>
    </div>
  );
}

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

export function ChanceGame({balance, soundEnabled, spendStars, creditWin, showToast}: MiniGameProps) {
  const [bet, setBet] = useState(50);
  const [chance, setChance] = useState(40);
  const [roll, setRoll] = useState<number | null>(null);

  const mult = round2(96 / chance);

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
