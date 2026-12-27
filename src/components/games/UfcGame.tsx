import {useEffect, useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {Clock, RefreshCw} from 'lucide-react';
import ufcOctagonBg from '../../assets/images/ufc_octagon_bg_1798365432980.jpg';
import ufcRedIdleSrc from '../../assets/images/ufc_red_idle_1798365431591.jpg';
import ufcRedWinSrc from '../../assets/images/ufc_red_win_1798365431733.jpg';
import ufcBlueIdleSrc from '../../assets/images/ufc_blue_idle_1798365433619.jpg';
import ufcBlueWinSrc from '../../assets/images/ufc_blue_win_1798365433032.jpg';
import {formatStars, round2} from '../../store/useGameStore';
import {soundFX} from '../../utils/sound';
import {StarGlyph} from '../GiftIcon';
import {ModalShell} from '../Modals';

export interface MiniGameProps {
  balance: number;
  soundEnabled: boolean;
  spendStars: (amount: number, title: string, subtitle: string) => boolean;
  creditWin: (amount: number, title: string, subtitle: string) => void;
  showToast: (text: string, tone?: 'emerald' | 'gold' | 'red') => void;
}

type Corner = 'red' | 'blue';
type RoundPhase = 'pick' | 'countdown' | 'fight';
type FightStep = 'enter' | 'exchange1' | 'exchange2' | 'exchange3' | 'ko' | 'victory';

interface RoundHistoryItem {
  id: number;
  timestamp: string;
  bank: number;
  payout: number;
  winner: Corner;
  participants: number;
  userCorner?: Corner;
  userBet?: number;
}

interface ActiveBet {
  corner: Corner;
  amount: number;
}

interface KeyedSprites {
  redIdle: string;
  redWin: string;
  blueIdle: string;
  blueWin: string;
}

// Cache chroma-keyed sprites across tab switches so fighters appear immediately
let cachedSprites: KeyedSprites | null = null;
let spritePromise: Promise<KeyedSprites> | null = null;

function keyChromaGreen(src: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d', {willReadFrequently: true});
      if (!ctx) {
        resolve(src);
        return;
      }
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imageData.data;
      const w = canvas.width;
      const h = canvas.height;

      let minX = w;
      let minY = h;
      let maxX = 0;
      let maxY = 0;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          const maxRB = r > b ? r : b;
          const avgRB = (r + b) * 0.5;
          const gExcess = g - maxRB;

          // Smooth anti-aliased chroma-key with soft green despill for 3D renders
          if (g > 95 && gExcess > 40) {
            d[i + 3] = 0;
          } else if (g > 65 && gExcess > 10) {
            const t = 1 - (gExcess - 10) / 30;
            const alpha = Math.round(d[i + 3] * Math.max(0, Math.min(1, t)));
            d[i + 3] = alpha;
            d[i + 1] = Math.min(g, Math.round(avgRB + 4));
            if (alpha > 45) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          } else {
            if (gExcess > 3) {
              d[i + 1] = Math.min(g, maxRB);
            }
            if (d[i + 3] > 24) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          }
        }
      }

      ctx.putImageData(imageData, 0, 0);

      // Crop tight transparent bounds so idle & victory poses align on the octagon mat
      if (maxX > minX && maxY > minY) {
        const pad = 6;
        const sx = Math.max(0, minX - pad);
        const sy = Math.max(0, minY - pad);
        const sw = Math.min(w - sx, maxX - minX + pad * 2);
        const sh = Math.min(h - sy, maxY - minY + pad * 2);
        const cropped = document.createElement('canvas');
        cropped.width = sw;
        cropped.height = sh;
        const cctx = cropped.getContext('2d');
        if (cctx) {
          cctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
          resolve(cropped.toDataURL('image/png'));
          return;
        }
      }

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

function loadKeyedSprites(): Promise<KeyedSprites> {
  if (cachedSprites) return Promise.resolve(cachedSprites);
  if (!spritePromise) {
    spritePromise = Promise.all([
      keyChromaGreen(ufcRedIdleSrc),
      keyChromaGreen(ufcRedWinSrc),
      keyChromaGreen(ufcBlueIdleSrc),
      keyChromaGreen(ufcBlueWinSrc),
    ]).then(([redIdle, redWin, blueIdle, blueWin]) => {
      cachedSprites = {redIdle, redWin, blueIdle, blueWin};
      return cachedSprites;
    });
  }
  return spritePromise;
}

const ROUND_SECONDS = 10;
const COUNTDOWN_START = 7;

const GARLAND_COLORS = ['#fbbf24', '#ef4444', '#22c55e', '#38bdf8', '#fbbf24', '#f43f5e', '#4ade80', '#60a5fa'];

function formatNowShort(): string {
  const now = new Date();
  return now.toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function createInitialHistory(): RoundHistoryItem[] {
  const winners: Corner[] = ['red', 'blue', 'red', 'blue', 'blue', 'red', 'red', 'blue'];
  const baseTime = Date.now();
  return winners.map((winner, idx) => {
    const dt = new Date(baseTime - (idx + 1) * 45000);
    return {
      id: 778506 - idx,
      timestamp: dt.toLocaleString('ru-RU', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
      bank: 0,
      payout: 0,
      winner,
      participants: 0,
    };
  });
}

function StringLights() {
  const bulbs = 11;
  return (
    <div className="pointer-events-none absolute top-0 inset-x-0 z-20 h-9 overflow-hidden" aria-hidden="true">
      <svg viewBox="0 0 400 36" preserveAspectRatio="none" className="w-full h-full">
        <path
          d="M -6 3 Q 200 30 406 3"
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.2"
        />
        {Array.from({length: bulbs}).map((_, i) => {
          const t = (i + 0.5) / bulbs;
          const x = t * 400;
          // Quadratic bezier y for P0=( -6,3 ), P1=(200,30), P2=(406,3)
          const y = (1 - t) * (1 - t) * 3 + 2 * (1 - t) * t * 30 + t * t * 3;
          const color = GARLAND_COLORS[i % GARLAND_COLORS.length];
          return (
            <g key={i}>
              <circle cx={x} cy={y + 3.5} r="5.5" fill={color} opacity="0.28" />
              <circle cx={x} cy={y + 3.5} r="2.6" fill={color} />
              <circle cx={x} cy={y + 2.8} r="1" fill="#ffffff" opacity="0.8" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function UfcGame({balance, soundEnabled, spendStars, creditWin, showToast}: MiniGameProps) {
  const [sprites, setSprites] = useState<KeyedSprites | null>(cachedSprites);
  const [phase, setPhase] = useState<RoundPhase>('pick');
  const [timeLeft, setTimeLeft] = useState<number>(ROUND_SECONDS);
  const [selectedCorner, setSelectedCorner] = useState<Corner | null>(null);
  const [betInput, setBetInput] = useState<string>('10');
  const [activeBet, setActiveBet] = useState<ActiveBet | null>(null);
  const [fightStep, setFightStep] = useState<FightStep>('enter');
  const [winner, setWinner] = useState<Corner>('red');
  const [history, setHistory] = useState<RoundHistoryItem[]>(() => createInitialHistory());
  const [showHistory, setShowHistory] = useState(false);
  const [impactFlash, setImpactFlash] = useState<'none' | 'left' | 'right' | 'ko'>('none');
  const [shake, setShake] = useState(false);

  const timersRef = useRef<number[]>([]);
  const activeBetRef = useRef<ActiveBet | null>(null);
  const soundRef = useRef(soundEnabled);
  const roundCounterRef = useRef(778507);

  activeBetRef.current = activeBet;
  soundRef.current = soundEnabled;

  useEffect(() => {
    let alive = true;
    loadKeyedSprites().then((loaded) => {
      if (alive) setSprites(loaded);
    });
    return () => {
      alive = false;
    };
  }, []);

  const clearFightTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearFightTimers();
  }, []);

  const startFightSequence = () => {
    clearFightTimers();
    const roundWinner: Corner = Math.random() < 0.5 ? 'red' : 'blue';
    setWinner(roundWinner);
    setPhase('fight');
    setFightStep('enter');
    setImpactFlash('none');

    const schedule = (ms: number, fn: () => void) => {
      const id = window.setTimeout(fn, ms);
      timersRef.current.push(id);
    };

    const pulseShake = (duration = 180) => {
      setShake(true);
      schedule(duration, () => setShake(false));
    };

    schedule(420, () => {
      setFightStep('exchange1');
      setImpactFlash('right');
      soundFX.crash(soundRef.current);
      pulseShake(130);
    });

    schedule(680, () => setImpactFlash('none'));

    schedule(920, () => {
      setFightStep('exchange2');
      setImpactFlash('left');
      soundFX.crash(soundRef.current);
      pulseShake(130);
    });

    schedule(1180, () => setImpactFlash('none'));

    schedule(1400, () => {
      setFightStep('exchange3');
    });

    schedule(1700, () => {
      setFightStep('ko');
      setImpactFlash('ko');
      soundFX.crash(soundRef.current);
      pulseShake(280);
    });

    schedule(2060, () => {
      setImpactFlash('none');
    });

    schedule(2420, () => {
      setFightStep('victory');
      const betNow = activeBetRef.current;
      const won = betNow ? betNow.corner === roundWinner : false;
      if (won && betNow) {
        const payout = round2(betNow.amount * 2);
        creditWin(
          payout,
          'Победа UFC X2',
          roundWinner === 'red' ? 'Левый угол · ×2' : 'Правый угол · ×2',
        );
        soundFX.win(soundRef.current);
        showToast(`Нокаут! +${formatStars(payout)} Stars`, 'emerald');
      } else if (betNow) {
        soundFX.crash(soundRef.current);
        showToast(
          roundWinner === 'red' ? 'Победил левый угол' : 'Победил правый угол',
          'red',
        );
      } else {
        soundFX.tick(soundRef.current);
      }

      const roundId = roundCounterRef.current;
      roundCounterRef.current += 1;
      const bank = betNow ? betNow.amount : 0;
      const payout = won && betNow ? round2(betNow.amount * 2) : 0;

      setHistory((prev) => [
        {
          id: roundId,
          timestamp: formatNowShort(),
          bank,
          payout,
          winner: roundWinner,
          participants: betNow ? 1 : 0,
          userCorner: betNow?.corner,
          userBet: betNow?.amount,
        },
        ...prev.slice(0, 29),
      ]);
    });

    schedule(4650, () => {
      setActiveBet(null);
      setSelectedCorner(null);
      setTimeLeft(ROUND_SECONDS);
      setPhase('pick');
      setFightStep('enter');
      setImpactFlash('none');
    });
  };

  // Continuous countdown timer matching the live octagon round loop
  useEffect(() => {
    if (phase === 'fight') return;

    const timer = window.setTimeout(() => {
      if (timeLeft <= 1) {
        startFightSequence();
        return;
      }
      const next = timeLeft - 1;
      setTimeLeft(next);
      if (next <= COUNTDOWN_START) {
        setPhase('countdown');
      }
      if (next <= 3) {
        soundFX.tick(soundRef.current);
      }
    }, 1000);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, timeLeft]);

  const parsedBet = useMemo(() => {
    const num = Number(betInput);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return Math.round(num);
  }, [betInput]);

  const handleSelectCorner = (corner: Corner) => {
    if (phase === 'fight') return;
    if (activeBet) {
      showToast('Ставка на этот раунд уже принята', 'gold');
      return;
    }
    setSelectedCorner(corner);
    soundFX.click(soundEnabled);
  };

  const handleAdjustBet = (delta: number) => {
    const base = parsedBet || 10;
    const next = Math.max(10, Math.min(Math.max(10, Math.floor(balance)), base + delta));
    setBetInput(String(next));
    soundFX.click(soundEnabled);
  };

  const handleMaxBet = () => {
    const maxVal = Math.max(10, Math.floor(balance));
    setBetInput(String(maxVal));
    soundFX.click(soundEnabled);
  };

  const handlePlaceBet = () => {
    if (!selectedCorner) {
      showToast('Сначала выберите бойца', 'gold');
      return;
    }
    if (phase === 'fight') {
      showToast('Бой уже идёт — дождитесь следующего раунда', 'gold');
      return;
    }
    if (activeBet) return;
    if (parsedBet < 10) {
      showToast('Минимальная ставка — 10 Stars', 'red');
      return;
    }
    if (parsedBet > balance) {
      showToast('Недостаточно Stars на балансе', 'red');
      return;
    }
    const ok = spendStars(
      parsedBet,
      'Ставка UFC X2',
      selectedCorner === 'red' ? 'Левый угол · ×2' : 'Правый угол · ×2',
    );
    if (!ok) return;
    setActiveBet({corner: selectedCorner, amount: parsedBet});
    soundFX.cashout(soundEnabled);
    showToast(
      `Ставка ${formatStars(parsedBet)} Stars · ${selectedCorner === 'red' ? 'Левый угол' : 'Правый угол'}`,
      'emerald',
    );
  };

  const handleSwitchFighter = () => {
    if (activeBet || phase === 'fight') return;
    setSelectedCorner((prev) => (prev === 'red' ? 'blue' : 'red'));
    soundFX.click(soundEnabled);
  };

  const redIsWinner = winner === 'red';
  const isKoOrVictory = phase === 'fight' && (fightStep === 'ko' || fightStep === 'victory');

  // Animation states for left (red) fighter
  const redAnim = useMemo(() => {
    if (phase === 'pick') {
      return {
        x: 0,
        y: [0, -4, 0],
        scale: selectedCorner === 'red' ? 1.05 : selectedCorner === 'blue' ? 0.94 : 1,
        rotate: 0,
        opacity: selectedCorner === 'blue' ? 0.62 : 1,
      };
    }
    if (phase === 'countdown') {
      return {
        x: -120,
        y: 0,
        scale: 0.85,
        rotate: -8,
        opacity: 0,
      };
    }
    switch (fightStep) {
      case 'enter':
        return {x: 8, y: [0, -5, 0], scale: 1.02, rotate: 0, opacity: 1};
      case 'exchange1':
        return {x: 68, y: -6, scale: 1.08, rotate: 9, opacity: 1};
      case 'exchange2':
        return {x: -10, y: 4, scale: 0.96, rotate: -10, opacity: 1};
      case 'exchange3':
        return {x: redIsWinner ? -14 : 26, y: 0, scale: 1.03, rotate: redIsWinner ? -6 : 4, opacity: 1};
      case 'ko':
        return redIsWinner
          ? {x: 88, y: -8, scale: 1.16, rotate: 12, opacity: 1}
          : {x: -180, y: -90, scale: 1.65, rotate: -230, opacity: 0};
      case 'victory':
        return redIsWinner
          ? {x: 0, y: [0, -10, 0], scale: 1.18, rotate: 0, opacity: 1}
          : {x: -220, y: -120, scale: 0.8, rotate: -280, opacity: 0};
    }
  }, [phase, fightStep, selectedCorner, redIsWinner]);

  // Animation states for right (blue) fighter (base image flipped horizontally)
  const blueAnim = useMemo(() => {
    if (phase === 'pick') {
      return {
        x: 0,
        y: [0, -4, 0],
        scale: selectedCorner === 'blue' ? 1.05 : selectedCorner === 'red' ? 0.94 : 1,
        rotate: 0,
        opacity: selectedCorner === 'red' ? 0.62 : 1,
      };
    }
    if (phase === 'countdown') {
      return {
        x: 120,
        y: 0,
        scale: 0.85,
        rotate: 8,
        opacity: 0,
      };
    }
    switch (fightStep) {
      case 'enter':
        return {x: -8, y: [0, -5, 0], scale: 1.02, rotate: 0, opacity: 1};
      case 'exchange1':
        return {x: 12, y: 4, scale: 0.96, rotate: 10, opacity: 1};
      case 'exchange2':
        return {x: -68, y: -6, scale: 1.08, rotate: -9, opacity: 1};
      case 'exchange3':
        return {x: !redIsWinner ? 14 : -26, y: 0, scale: 1.03, rotate: !redIsWinner ? 6 : -4, opacity: 1};
      case 'ko':
        return !redIsWinner
          ? {x: -88, y: -8, scale: 1.16, rotate: -12, opacity: 1}
          : {x: 180, y: -90, scale: 1.65, rotate: 230, opacity: 0};
      case 'victory':
        return !redIsWinner
          ? {x: 0, y: [0, -10, 0], scale: 1.18, rotate: 0, opacity: 1}
          : {x: 220, y: -120, scale: 0.8, rotate: 280, opacity: 0};
    }
  }, [phase, fightStep, selectedCorner, redIsWinner]);

  const usdEstimate = (parsedBet * 0.013).toFixed(2);
  const statusCorner = activeBet?.corner ?? selectedCorner;

  return (
    <div className="space-y-4 max-w-xl mx-auto">
      {/* Main Octagon Arena Card */}
      <motion.div
        animate={shake ? {x: [-6, 6, -4, 4, 0], y: [2, -2, 1, -1, 0]} : {x: 0, y: 0}}
        transition={{duration: 0.24}}
        className="relative rounded-3xl overflow-hidden border border-white/[0.08] bg-[#070a0b] shadow-[0_22px_50px_rgba(0,0,0,0.6)] h-[290px] sm:h-[330px] select-none"
      >
        {/* Octagon Stage Background */}
        <img
          src={ufcOctagonBg}
          alt="Арена октагон UFC"
          referrerPolicy="no-referrer"
          className={`absolute inset-0 w-full h-full object-cover object-center transition-all duration-500 ${
            phase === 'countdown' ? 'scale-105 brightness-45 blur-[3px]' : 'scale-100 brightness-90'
          }`}
        />

        {/* Dark atmospheric vignette */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              phase === 'countdown'
                ? 'radial-gradient(circle at 50% 50%, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0.82) 78%)'
                : 'radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0.06) 0%, rgba(0,0,0,0.72) 86%)',
          }}
        />

        {/* Festive String Lights matching the reference octagon */}
        <StringLights />

        {/* Neon Corner Bars (Red Left / Blue Right) */}
        <div
          className={`pointer-events-none absolute left-0 top-0 bottom-0 w-2 sm:w-2.5 z-20 transition-all duration-300 ${
            statusCorner === 'red' || phase === 'countdown' || (phase === 'fight' && fightStep === 'victory' && redIsWinner)
              ? 'bg-rose-500 shadow-[0_0_24px_rgba(244,63,94,0.95),0_0_48px_rgba(244,63,94,0.55)] opacity-100'
              : 'bg-rose-500/75 shadow-[0_0_16px_rgba(244,63,94,0.55)] opacity-85'
          }`}
        />
        <div
          className={`pointer-events-none absolute right-0 top-0 bottom-0 w-2 sm:w-2.5 z-20 transition-all duration-300 ${
            statusCorner === 'blue' || phase === 'countdown' || (phase === 'fight' && fightStep === 'victory' && !redIsWinner)
              ? 'bg-sky-500 shadow-[0_0_24px_rgba(14,165,233,0.95),0_0_48px_rgba(14,165,233,0.55)] opacity-100'
              : 'bg-sky-500/75 shadow-[0_0_16px_rgba(14,165,233,0.55)] opacity-85'
          }`}
        />

        {/* Winner corner spotlight glow during celebration */}
        <AnimatePresence>
          {phase === 'fight' && fightStep === 'victory' && (
            <motion.div
              key="victory-glow"
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              className="pointer-events-none absolute inset-0 z-10"
              style={{
                background: redIsWinner
                  ? 'radial-gradient(circle at 50% 52%, rgba(244,63,94,0.34) 0%, transparent 64%)'
                  : 'radial-gradient(circle at 50% 52%, rgba(14,165,233,0.34) 0%, transparent 64%)',
              }}
            />
          )}
        </AnimatePresence>

        {/* Subtle hit impact flash */}
        <AnimatePresence>
          {impactFlash !== 'none' && (
            <motion.div
              key={`flash-${impactFlash}`}
              initial={{opacity: 0.75, scale: 0.6}}
              animate={{opacity: 0, scale: impactFlash === 'ko' ? 2.1 : 1.35}}
              exit={{opacity: 0}}
              transition={{duration: impactFlash === 'ko' ? 0.42 : 0.24}}
              className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
            >
              {impactFlash === 'ko' ? (
                <div className="absolute inset-0 bg-gradient-to-tr from-rose-600/45 via-amber-400/35 to-rose-500/40" />
              ) : (
                <div
                  className={`w-24 h-24 rounded-full blur-md ${
                    impactFlash === 'right' ? 'translate-x-10 bg-amber-300/80' : '-translate-x-10 bg-sky-200/80'
                  }`}
                />
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Interactive Click Zones for Selecting Left / Right Corner */}
        {phase !== 'fight' && (
          <div className="absolute inset-0 z-25 grid grid-cols-2">
            <button
              type="button"
              onClick={() => handleSelectCorner('red')}
              className="cursor-pointer bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rose-400/70"
              aria-label="Выбрать левый угол"
            />
            <button
              type="button"
              onClick={() => handleSelectCorner('blue')}
              className="cursor-pointer bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400/70"
              aria-label="Выбрать правый угол"
            />
          </div>
        )}

        {/* Fighter Sprites Stage */}
        <div className="pointer-events-none absolute inset-0 z-15 flex items-end justify-center pb-10 sm:pb-11 px-4">
          {/* Victory centered single fighter */}
          {phase === 'fight' && fightStep === 'victory' ? (
            <motion.div
              key={`champ-${winner}`}
              initial={{scale: 0.72, y: 24, opacity: 0}}
              animate={{scale: 1.05, y: [0, -8, 0], opacity: 1}}
              transition={{
                scale: {type: 'spring', stiffness: 260, damping: 18},
                y: {duration: 0.75, repeat: Infinity, ease: 'easeInOut'},
                opacity: {duration: 0.18},
              }}
              className="relative flex flex-col items-center justify-end h-[220px] sm:h-[255px]"
            >
              <div
                className={`absolute bottom-1 w-36 h-6 rounded-full blur-md ${
                  redIsWinner ? 'bg-rose-500/45' : 'bg-sky-500/45'
                }`}
              />
              {sprites && (
                <img
                  src={redIsWinner ? sprites.redWin : sprites.blueWin}
                  alt={redIsWinner ? 'Победитель — левый угол' : 'Победитель — правый угол'}
                  className="h-full w-auto object-contain drop-shadow-[0_14px_26px_rgba(0,0,0,0.8)]"
                  style={{imageRendering: 'pixelated'}}
                />
              )}
              <span
                className={`mt-1 text-xs font-extrabold tracking-wide uppercase ${
                  redIsWinner ? 'text-rose-300' : 'text-sky-300'
                }`}
              >
                {redIsWinner ? 'Победа · Левый угол' : 'Победа · Правый угол'}
              </span>
            </motion.div>
          ) : (
            <div className="relative w-full max-w-[390px] flex items-end justify-between px-3 sm:px-6">
              {/* Left (Red) Fighter */}
              <motion.div
                animate={redAnim}
                transition={
                  phase === 'pick'
                    ? {
                        y: {duration: 1.6, repeat: Infinity, ease: 'easeInOut'},
                        default: {duration: 0.25},
                      }
                    : fightStep === 'ko' && !redIsWinner
                      ? {duration: 0.68, ease: [0.16, 1, 0.3, 1]}
                      : {duration: 0.24, ease: [0.22, 1, 0.36, 1]}
                }
                className="relative flex flex-col items-center w-[46%]"
              >
                {phase === 'pick' && selectedCorner === 'red' && (
                  <div className="absolute -inset-2 rounded-full bg-rose-500/22 blur-xl" />
                )}
                <div className="h-[155px] sm:h-[188px] flex items-end justify-center relative">
                  {sprites && (
                    <img
                      src={sprites.redIdle}
                      alt="Боец левый угол"
                      className={`h-full w-auto object-contain transition-all duration-150 ${
                        phase === 'fight' && fightStep === 'exchange2'
                          ? 'brightness-150 saturate-150 drop-shadow-[0_0_16px_rgba(255,255,255,0.75)]'
                          : phase === 'fight' && fightStep === 'ko' && !redIsWinner
                            ? 'brightness-125 sepia hue-rotate-[-40deg] saturate-[4] drop-shadow-[0_0_24px_rgba(244,63,94,0.95)]'
                            : 'drop-shadow-[0_12px_18px_rgba(0,0,0,0.85)]'
                      }`}
                      style={{imageRendering: 'pixelated'}}
                    />
                  )}
                </div>
                {phase === 'pick' && (
                  <span
                    className={`mt-1.5 text-xs sm:text-sm font-extrabold whitespace-nowrap transition-opacity ${
                      selectedCorner === 'blue' ? 'text-rose-400/55' : 'text-rose-400'
                    }`}
                  >
                    Левый угол
                  </span>
                )}
              </motion.div>

              {/* Right (Blue) Fighter */}
              <motion.div
                animate={blueAnim}
                transition={
                  phase === 'pick'
                    ? {
                        y: {duration: 1.6, repeat: Infinity, ease: 'easeInOut', delay: 0.35},
                        default: {duration: 0.25},
                      }
                    : fightStep === 'ko' && redIsWinner
                      ? {duration: 0.68, ease: [0.16, 1, 0.3, 1]}
                      : {duration: 0.24, ease: [0.22, 1, 0.36, 1]}
                }
                className="relative flex flex-col items-center w-[46%]"
              >
                {phase === 'pick' && selectedCorner === 'blue' && (
                  <div className="absolute -inset-2 rounded-full bg-sky-500/22 blur-xl" />
                )}
                <div className="h-[155px] sm:h-[188px] flex items-end justify-center relative">
                  {sprites && (
                    <img
                      src={sprites.blueIdle}
                      alt="Боец правый угол"
                      className={`h-full w-auto object-contain -scale-x-100 transition-all duration-150 ${
                        phase === 'fight' && fightStep === 'exchange1'
                          ? 'brightness-150 saturate-150 drop-shadow-[0_0_16px_rgba(255,255,255,0.75)]'
                          : phase === 'fight' && fightStep === 'ko' && redIsWinner
                            ? 'brightness-125 sepia hue-rotate-[-40deg] saturate-[4] drop-shadow-[0_0_24px_rgba(244,63,94,0.95)]'
                            : 'drop-shadow-[0_12px_18px_rgba(0,0,0,0.85)]'
                      }`}
                      style={{imageRendering: 'pixelated'}}
                    />
                  )}
                </div>
                {phase === 'pick' && (
                  <span
                    className={`mt-1.5 text-xs sm:text-sm font-extrabold whitespace-nowrap transition-opacity ${
                      selectedCorner === 'red' ? 'text-sky-400/55' : 'text-sky-400'
                    }`}
                  >
                    Правый угол
                  </span>
                )}
              </motion.div>
            </div>
          )}
        </div>

        {/* Giant Dramatic Countdown Overlay (7 → 1) */}
        <AnimatePresence mode="wait">
          {phase === 'countdown' && (
            <motion.div
              key={`cd-${timeLeft}`}
              initial={{scale: 1.5, opacity: 0}}
              animate={{scale: 1, opacity: 1}}
              exit={{scale: 0.72, opacity: 0}}
              transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
              className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center"
            >
              <span
                className="font-display text-7xl sm:text-8xl font-black text-white tabular-nums leading-none"
                style={{
                  textShadow:
                    '0 0 28px rgba(255,255,255,0.55), 0 0 60px rgba(255,255,255,0.22), 0 6px 24px rgba(0,0,0,0.9)',
                }}
              >
                {timeLeft}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Subtle Status Bar inside Octagon bottom edge */}
        <div className="pointer-events-none absolute bottom-2 inset-x-0 z-20 flex justify-center">
          <span className="text-[11px] font-bold tracking-[0.18em] text-white/55 uppercase">
            {isKoOrVictory ? 'Нокаут' : 'UFC X2'}
          </span>
        </div>
      </motion.div>

      {/* Status Caption */}
      <div className="text-center">
        <p className="text-base sm:text-lg font-extrabold text-white tracking-tight">
          {phase === 'fight' ? (
            fightStep === 'victory' ? (
              <span>
                Победил{' '}
                <span className={redIsWinner ? 'text-rose-400' : 'text-sky-400'}>
                  {redIsWinner ? 'левый угол' : 'правый угол'}
                </span>
              </span>
            ) : (
              'Бой'
            )
          ) : statusCorner === 'red' ? (
            <span>
              Выбран <span className="text-rose-400">левый угол</span>
            </span>
          ) : statusCorner === 'blue' ? (
            <span>
              Выбран <span className="text-sky-400">правый угол</span>
            </span>
          ) : (
            'Выберите бойца'
          )}
        </p>
      </div>

      {/* Timer + History Strip + ×2 + Clock History Button */}
      <div className="flex items-center gap-2 rounded-2xl bg-[#101618] border border-white/[0.07] px-2.5 py-2">
        <div className="flex items-center gap-1 text-xs font-extrabold text-slate-200 bg-white/[0.06] rounded-xl px-2.5 py-1.5 whitespace-nowrap shrink-0 tabular-nums">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          <span>{phase === 'fight' ? 'Бой' : timeLeft}</span>
        </div>

        <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0">
          {history.slice(0, 6).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setShowHistory(true)}
              className={`rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                item.winner === 'red'
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                  : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
              }`}
            >
              {item.winner === 'red' ? 'Левый угол' : 'Правый угол'}
            </button>
          ))}
        </div>

        <span className="text-xs font-extrabold text-white/85 bg-white/[0.06] rounded-xl px-2 py-1.5 whitespace-nowrap shrink-0">
          ×2
        </span>

        <button
          type="button"
          onClick={() => setShowHistory(true)}
          aria-label="История игр UFC X2"
          className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-slate-200 shrink-0 cursor-pointer transition-colors"
        >
          <Clock className="w-4 h-4" />
        </button>
      </div>

      {/* Betting Controls Panel */}
      {!selectedCorner && !activeBet ? (
        <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-5 text-center space-y-4">
          <p className="text-sm font-medium text-[#8b9a9e]">
            Выберите бойца для того чтобы делать ставки
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={phase === 'fight'}
              onClick={() => handleSelectCorner('red')}
              className="h-12 rounded-2xl bg-rose-500/18 hover:bg-rose-500/26 border border-rose-500/40 text-rose-300 font-extrabold text-sm cursor-pointer disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              Левый угол
            </button>
            <button
              type="button"
              disabled={phase === 'fight'}
              onClick={() => handleSelectCorner('blue')}
              className="h-12 rounded-2xl bg-sky-500/18 hover:bg-sky-500/26 border border-sky-500/40 text-sky-300 font-extrabold text-sm cursor-pointer disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              Правый угол
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-3.5">
          <p className="text-center text-xs font-semibold text-[#8b9a9e]">
            Введите сумму ставки
          </p>

          <div className="flex flex-col items-center">
            <div className="flex items-center justify-center gap-2">
              <StarGlyph className="w-6 h-6" />
              <input
                type="number"
                inputMode="numeric"
                min={10}
                value={betInput}
                disabled={Boolean(activeBet) || phase === 'fight'}
                onChange={(e) => setBetInput(e.target.value.replace(/[^\d]/g, ''))}
                aria-label="Сумма ставки в Stars"
                className="w-28 bg-transparent text-center text-3xl font-black text-white tabular-nums focus:outline-none disabled:opacity-60"
              />
            </div>
            <span className="text-xs font-semibold text-[#8b9a9e] tabular-nums mt-0.5">
              ≈ ${usdEstimate}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={Boolean(activeBet) || phase === 'fight'}
              onClick={() => handleAdjustBet(-10)}
              className="h-11 rounded-2xl bg-[#161e21] hover:bg-[#1d272b] border border-white/[0.07] text-sm font-extrabold text-slate-200 tabular-nums cursor-pointer disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              -10
            </button>
            <button
              type="button"
              disabled={Boolean(activeBet) || phase === 'fight'}
              onClick={() => handleAdjustBet(50)}
              className="h-11 rounded-2xl bg-[#161e21] hover:bg-[#1d272b] border border-white/[0.07] text-sm font-extrabold text-slate-200 tabular-nums cursor-pointer disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              +50
            </button>
            <button
              type="button"
              disabled={Boolean(activeBet) || phase === 'fight'}
              onClick={handleMaxBet}
              className="h-11 rounded-2xl bg-[#161e21] hover:bg-[#1d272b] border border-white/[0.07] text-sm font-extrabold text-slate-200 cursor-pointer disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              MAX
            </button>
          </div>

          <button
            type="button"
            disabled={Boolean(activeBet) || phase === 'fight'}
            onClick={handlePlaceBet}
            className={`w-full h-12 rounded-2xl font-extrabold text-sm cursor-pointer transition-all disabled:cursor-not-allowed whitespace-nowrap ${
              activeBet
                ? 'bg-emerald-500/18 border border-emerald-500/35 text-emerald-300'
                : phase === 'fight'
                  ? 'bg-white/[0.06] text-[#8b9a9e]'
                  : statusCorner === 'red'
                    ? 'bg-gradient-to-r from-rose-500 to-rose-600 text-white shadow-[0_8px_24px_rgba(244,63,94,0.35)] hover:brightness-110'
                    : 'bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-[0_8px_24px_rgba(14,165,233,0.35)] hover:brightness-110'
            }`}
          >
            {activeBet
              ? `Ставка принята · ${formatStars(activeBet.amount)} Stars`
              : phase === 'fight'
                ? 'Бой идёт...'
                : 'Сделать ставку'}
          </button>

          <button
            type="button"
            disabled={Boolean(activeBet) || phase === 'fight'}
            onClick={handleSwitchFighter}
            className="w-full h-11 rounded-2xl bg-[#161e21] hover:bg-[#1d272b] border border-white/[0.07] text-xs font-bold text-slate-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Сменить бойца</span>
          </button>
        </div>
      )}

      {/* Participants Card */}
      <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm sm:text-base font-extrabold text-white">Список участников</h3>
          <span className="text-xs font-semibold text-[#8b9a9e] flex items-center gap-1.5 whitespace-nowrap">
            <Clock className="w-3.5 h-3.5" />
            <span>{phase === 'fight' ? 'Бой идёт' : 'Ожидание'}</span>
          </span>
        </div>

        {activeBet ? (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#161e21] border border-white/[0.06] px-3.5 py-3">
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">Ваша ставка</p>
              <p
                className={`text-xs font-semibold ${
                  activeBet.corner === 'red' ? 'text-rose-400' : 'text-sky-400'
                }`}
              >
                {activeBet.corner === 'red' ? 'Левый угол' : 'Правый угол'} · ×2
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-sm font-extrabold text-white tabular-nums shrink-0">
              <StarGlyph className="w-4 h-4" />
              <span>{formatStars(activeBet.amount)}</span>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#141b1e] border border-white/[0.05] py-7 text-center">
            <p className="text-sm font-medium text-[#8b9a9e]">Ожидание ставок</p>
          </div>
        )}
      </div>

      {/* History Modal matching video "История игр · UFC X2" */}
      {showHistory && (
        <ModalShell title="История игр · UFC X2" onClose={() => setShowHistory(false)}>
          <div className="space-y-3 max-h-[62vh] overflow-y-auto pr-1">
            {history.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-[#161e21] border border-white/[0.07] p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs text-[#8b9a9e]">
                  <span>{item.timestamp}</span>
                  <span className="font-mono-num text-slate-300">№ {item.id}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[11px] text-[#8b9a9e]">Банк</p>
                    <p className="text-sm font-extrabold text-white tabular-nums">
                      {formatStars(item.bank)} Stars
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#8b9a9e]">Выплата</p>
                    <p className="text-sm font-extrabold text-emerald-400 tabular-nums">
                      {formatStars(item.payout)} Stars
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs pt-1 border-t border-white/[0.06]">
                  <span
                    className={`font-bold ${
                      item.winner === 'red' ? 'text-rose-400' : 'text-sky-400'
                    }`}
                  >
                    {item.winner === 'red' ? 'Победа · Красный угол' : 'Победа · Синий угол'}
                  </span>
                  <span className="text-[#8b9a9e] tabular-nums">
                    Участники · {item.participants}
                  </span>
                </div>
                {item.participants === 0 && (
                  <p className="text-[11px] text-[#8b9a9e]">
                    Состав участников этого раунда не сохранён
                  </p>
                )}
              </div>
            ))}
          </div>
        </ModalShell>
      )}
    </div>
  );
}
