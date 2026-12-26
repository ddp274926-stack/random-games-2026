import {useCallback, useEffect, useRef, useState} from 'react';
import {Clock} from 'lucide-react';
import {CRASH_BOT_PLAYERS} from '../../data/catalog';
import {formatStars, round2} from '../../store/useGameStore';
import {soundFX} from '../../utils/sound';
import {StarGlyph} from '../GiftIcon';

type Phase = 'waiting' | 'flying' | 'crashed';

interface Participant {
  id: string;
  name: string;
  color: string;
  initials: string;
  bet: number;
  target: number;
  cashedAt?: number;
  isMe?: boolean;
}

interface CrashGameProps {
  balance: number;
  soundEnabled: boolean;
  userName: string;
  spendStars: (amount: number, title: string, subtitle: string) => boolean;
  creditWin: (amount: number, title: string, subtitle: string) => void;
  showToast: (text: string, tone?: 'emerald' | 'gold' | 'red') => void;
}

function generateCrashPoint(): number {
  const r = Math.random();
  if (r < 0.08) return round2(1.0 + Math.random() * 0.14);
  if (r < 0.56) return round2(1.15 + Math.random() * 1.15);
  if (r < 0.85) return round2(2.3 + Math.random() * 2.5);
  return round2(4.8 + Math.random() * 7.5);
}

function generateBots(): Participant[] {
  const count = 3 + Math.floor(Math.random() * 2);
  const shuffled = [...CRASH_BOT_PLAYERS].sort(() => Math.random() - 0.5).slice(0, count);
  return shuffled.map((p, idx) => ({
    id: `bot-${idx}-${Date.now()}`,
    name: p.name,
    color: p.color,
    initials: p.initials,
    bet: [10, 25, 50, 125, 300][Math.floor(Math.random() * 5)],
    target: round2(1.14 + Math.random() * 2.9),
  }));
}

function historyColor(val: number): string {
  if (val < 1.2) return 'bg-[#2a1215] text-[#f87171] border-[#ef4444]/30';
  if (val < 2.2) return 'bg-[#0f2529] text-[#5eead4] border-[#2dd4bf]/25';
  if (val < 4.5) return 'bg-[#0d2b1f] text-[#34d399] border-[#10b981]/30';
  return 'bg-[#2d210f] text-[#fbbf24] border-[#f59e0b]/35';
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export function CrashGame({
  balance,
  soundEnabled,
  userName,
  spendStars,
  creditWin,
  showToast,
}: CrashGameProps) {
  const [phase, setPhase] = useState<Phase>('waiting');
  const [countdown, setCountdown] = useState(5);
  const [multiplier, setMultiplier] = useState(1.0);
  const [history, setHistory] = useState<number[]>([1.42, 1.01, 1.85, 1.89, 1.31, 3.73, 5.19]);
  const [betInput, setBetInput] = useState('10');
  const [autoEnabled, setAutoEnabled] = useState(false);
  const [autoTarget, setAutoTarget] = useState('2.00');
  const [queuedBet, setQueuedBet] = useState<number | null>(null);
  const [activeBet, setActiveBet] = useState<number | null>(null);
  const [cashedOutAt, setCashedOutAt] = useState<number | null>(null);
  const [roundNum, setRoundNum] = useState(8813);
  const [participants, setParticipants] = useState<Participant[]>(() => generateBots());

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rocketRef = useRef<HTMLDivElement | null>(null);
  const multTextRef = useRef<HTMLSpanElement | null>(null);
  const sparksRef = useRef<Spark[]>([]);
  const phaseRef = useRef<Phase>('waiting');
  const crashPointRef = useRef(2.15);
  const activeBetRef = useRef<number | null>(null);
  const cashedRef = useRef(false);
  const autoEnabledRef = useRef(false);
  const autoTargetRef = useRef(2.0);
  const queuedRef = useRef<number | null>(null);
  const roundNumRef = useRef(roundNum);
  const multRef = useRef(1.0);
  const soundRef = useRef(soundEnabled);
  const flightStartRef = useRef(0);
  const lastUiSyncRef = useRef(0);
  const rocketPosRef = useRef({x: 0.16, y: 0.78});

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    autoEnabledRef.current = autoEnabled;
    autoTargetRef.current = Math.max(1.05, parseFloat(autoTarget) || 2.0);
  }, [autoEnabled, autoTarget]);

  useEffect(() => {
    queuedRef.current = queuedBet;
  }, [queuedBet]);

  useEffect(() => {
    roundNumRef.current = roundNum;
  }, [roundNum]);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  const handleCashout = useCallback(
    (overrideMult?: number) => {
      if (phaseRef.current !== 'flying' || !activeBetRef.current || cashedRef.current) return;
      const mult = round2(overrideMult ?? multRef.current);
      const payout = round2(activeBetRef.current * mult);
      cashedRef.current = true;
      setCashedOutAt(mult);
      creditWin(payout, 'Выигрыш Орбита (Crash)', `Орбита · раунд #${roundNumRef.current} · ${mult.toFixed(2)}x`);
      soundFX.cashout(soundRef.current);
      showToast(`Забрали ${formatStars(payout)} Stars (${mult.toFixed(2)}x)!`, 'emerald');
      setParticipants((prev) => prev.map((p) => (p.isMe ? {...p, cashedAt: mult} : p)));
    },
    [creditWin, showToast]
  );

  // Dedicated 60FPS canvas loop for aurora sky, stars, trail, sparks, and direct rocket GPU transform
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stars = Array.from({length: 48}, (_, i) => ({
      x: ((i * 73.1) % 100) / 100,
      y: ((i * 39.7) % 62) / 100,
      r: (i % 3 === 0 ? 1.6 : 1.0),
      phase: i * 0.8,
    }));

    let raf = 0;
    let lastTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now / 1000;
      const w = canvas.getBoundingClientRect().width;
      const h = canvas.getBoundingClientRect().height;

      // Sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#040a0c');
      sky.addColorStop(0.55, '#071514');
      sky.addColorStop(1, '#081b15');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Drifting Aurora Borealis ribbons
      ctx.save();
      for (let b = 0; b < 3; b++) {
        const yBase = h * (0.14 + b * 0.11);
        const grad = ctx.createLinearGradient(0, yBase - 45, 0, yBase + 65);
        if (b === 0) {
          grad.addColorStop(0, 'rgba(25, 240, 164, 0)');
          grad.addColorStop(0.45, 'rgba(25, 240, 164, 0.22)');
          grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
        } else if (b === 1) {
          grad.addColorStop(0, 'rgba(45, 212, 191, 0)');
          grad.addColorStop(0.5, 'rgba(45, 212, 191, 0.18)');
          grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
        } else {
          grad.addColorStop(0, 'rgba(52, 211, 153, 0)');
          grad.addColorStop(0.5, 'rgba(52, 211, 153, 0.14)');
          grad.addColorStop(1, 'rgba(25, 240, 164, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.5);
        for (let x = 0; x <= w; x += 24) {
          const wave = Math.sin(x * 0.008 + t * (0.45 + b * 0.16) + b) * (18 + b * 6);
          ctx.lineTo(x, yBase + wave);
        }
        ctx.lineTo(w, yBase + 75);
        ctx.lineTo(0, yBase + 75);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Twinkling stars
      for (const s of stars) {
        const alpha = 0.3 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.8 + s.phase));
        ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 60FPS Flight physics & direct DOM updates
      const curPhase = phaseRef.current;
      if (curPhase === 'flying') {
        const elapsed = (now - flightStartRef.current) / 1000;
        const m = Math.max(1.0, Math.pow(Math.E, 0.165 * elapsed));
        multRef.current = round2(m);

        // Smooth asymptotic curve matching screenshots
        const prog = 1 - Math.exp(-elapsed * 0.36);
        const rx = 0.14 + prog * 0.56;
        const ry = 0.78 - prog * 0.46 + Math.sin(t * 6) * 0.006;
        rocketPosRef.current = {x: rx, y: ry};

        // Update multiplier readout directly at 60FPS without full React re-render
        if (multTextRef.current) {
          multTextRef.current.textContent = m.toFixed(2);
        }

        // Direct GPU transform on rocket sprite
        if (rocketRef.current) {
          const angle = -32 + prog * 8 + Math.sin(t * 8) * 1.5;
          rocketRef.current.style.transform = `translate3d(${rx * w}px, ${ry * h}px, 0) translate(-50%, -50%) rotate(${angle}deg)`;
        }

        // Spawn glowing flame particles behind rocket
        const px = rx * w - 26;
        const py = ry * h + 22;
        for (let i = 0; i < 2; i++) {
          sparksRef.current.push({
            x: px + (Math.random() * 10 - 5),
            y: py + (Math.random() * 10 - 5),
            vx: -70 - Math.random() * 65,
            vy: 35 + Math.random() * 45,
            life: 0,
            maxLife: 0.38 + Math.random() * 0.25,
            size: 2.5 + Math.random() * 4,
            color: i === 0 ? '#f97316' : '#fde047',
          });
        }

        // Luminous flight curve
        ctx.save();
        const trailGrad = ctx.createLinearGradient(0, h * 0.92, rx * w, ry * h);
        trailGrad.addColorStop(0, 'rgba(239, 68, 68, 0.05)');
        trailGrad.addColorStop(0.5, 'rgba(249, 115, 22, 0.45)');
        trailGrad.addColorStop(1, 'rgba(25, 240, 164, 0.85)');
        ctx.strokeStyle = trailGrad;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(w * 0.04, h * 0.92);
        ctx.quadraticCurveTo(w * (0.08 + prog * 0.22), h * 0.88, rx * w - 16, ry * h + 14);
        ctx.stroke();
        ctx.restore();

        // Throttle React state sync (~10Hz) for cashout button & bot list
        if (now - lastUiSyncRef.current > 95) {
          lastUiSyncRef.current = now;
          const mRounded = round2(m);
          setMultiplier(mRounded);

          setParticipants((prev) =>
            prev.map((p) => {
              if (!p.isMe && !p.cashedAt && mRounded >= p.target && mRounded < crashPointRef.current) {
                return {...p, cashedAt: p.target};
              }
              return p;
            })
          );

          if (
            activeBetRef.current &&
            !cashedRef.current &&
            autoEnabledRef.current &&
            mRounded >= autoTargetRef.current &&
            autoTargetRef.current <= crashPointRef.current
          ) {
            const exitM = autoTargetRef.current;
            const payout = round2(activeBetRef.current * exitM);
            cashedRef.current = true;
            setCashedOutAt(exitM);
            creditWin(payout, 'Выигрыш Орбита (Crash)', `Автовывод ${exitM.toFixed(2)}x · #${roundNumRef.current}`);
            soundFX.cashout(soundRef.current);
            showToast(`Автовывод: +${formatStars(payout)} Stars (${exitM.toFixed(2)}x)`, 'emerald');
            setParticipants((prev) => prev.map((p) => (p.isMe ? {...p, cashedAt: exitM} : p)));
          }
        }

        if (m >= crashPointRef.current) {
          const finalM = crashPointRef.current;
          multRef.current = finalM;
          setMultiplier(finalM);
          if (multTextRef.current) multTextRef.current.textContent = finalM.toFixed(2);
          setHistory((prev) => [finalM, ...prev].slice(0, 14));
          soundFX.crash(soundRef.current);
          // Crash burst particles
          for (let i = 0; i < 28; i++) {
            const ang = (Math.PI * 2 * i) / 28 + Math.random() * 0.2;
            const spd = 60 + Math.random() * 140;
            sparksRef.current.push({
              x: rx * w,
              y: ry * h,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              life: 0,
              maxLife: 0.55 + Math.random() * 0.35,
              size: 2.5 + Math.random() * 4.5,
              color: i % 2 === 0 ? '#ef4444' : '#f97316',
            });
          }
          setPhase('crashed');
        }
      } else if (curPhase === 'crashed' && rocketRef.current) {
        const {x, y} = rocketPosRef.current;
        rocketRef.current.style.transform = `translate3d(${x * w}px, ${y * h}px, 0) translate(-50%, -50%) rotate(22deg) scale(0.92)`;
      }

      // Render & step all particles
      const alive: Spark[] = [];
      for (const sp of sparksRef.current) {
        sp.life += dt;
        if (sp.life < sp.maxLife) {
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          const a = 1 - sp.life / sp.maxLife;
          ctx.globalAlpha = a;
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.size * (0.4 + 0.6 * a), 0, Math.PI * 2);
          ctx.fill();
          alive.push(sp);
        }
      }
      ctx.globalAlpha = 1;
      sparksRef.current = alive;

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [creditWin, showToast]);

  // Round phase countdown / restart state machine
  useEffect(() => {
    let timer = 0;

    if (phase === 'waiting') {
      let left = 5;
      setCountdown(left);
      timer = window.setInterval(() => {
        left -= 1;
        if (left > 0) {
          setCountdown(left);
          soundFX.tick(soundRef.current);
        } else {
          window.clearInterval(timer);
          crashPointRef.current = generateCrashPoint();
          setMultiplier(1.0);
          multRef.current = 1.0;
          cashedRef.current = false;
          setCashedOutAt(null);
          if (queuedRef.current && queuedRef.current > 0) {
            activeBetRef.current = queuedRef.current;
            setActiveBet(queuedRef.current);
            setQueuedBet(null);
          } else {
            activeBetRef.current = null;
            setActiveBet(null);
          }
          flightStartRef.current = performance.now();
          sparksRef.current = [];
          setPhase('flying');
        }
      }, 950);
    }

    if (phase === 'crashed') {
      timer = window.setTimeout(() => {
        activeBetRef.current = null;
        setActiveBet(null);
        setCashedOutAt(null);
        setRoundNum((r) => r + 1);
        setParticipants(generateBots());
        setPhase('waiting');
      }, 2600);
    }

    return () => {
      window.clearInterval(timer);
      window.clearTimeout(timer);
    };
  }, [phase]);

  const placeBet = () => {
    const val = Math.max(1, Math.floor(Number(betInput) || 0));
    if (val <= 0) return;
    if (val > balance) {
      showToast('Недостаточно Stars — пополните баланс сверху', 'red');
      return;
    }
    if (activeBet && phase === 'flying' && !cashedOutAt) {
      handleCashout();
      return;
    }
    if (queuedBet !== null) {
      creditWin(queuedBet, 'Отмена ставки Орбита', `Раунд #${roundNum}`);
      setQueuedBet(null);
      setParticipants((prev) => prev.filter((p) => !p.isMe));
      return;
    }
    const ok = spendStars(val, 'Ставка Орбита (Crash)', `Орбита · раунд #${roundNum}`);
    if (!ok) {
      showToast('Недостаточно Stars', 'red');
      return;
    }
    soundFX.click(soundEnabled);
    if (phase === 'waiting') {
      setQueuedBet(val);
      setParticipants((prev) => [
        {
          id: 'me',
          name: `${userName} (Вы)`,
          color: 'from-[#19f0a4] to-teal-700',
          initials: 'ВЫ',
          bet: val,
          target: 99,
          isMe: true,
        },
        ...prev,
      ]);
      showToast(`Ставка ${formatStars(val)} Stars принята`, 'emerald');
    } else {
      setQueuedBet(val);
      showToast(`Ставка ${formatStars(val)} Stars в очереди`, 'gold');
    }
  };

  const betNum = Math.max(0, Number(betInput) || 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <div className="lg:col-span-8 space-y-3">
        {/* 60FPS Aurora Sky + Forest + Cabin + Rocket */}
        <div className="relative h-[270px] sm:h-[320px] rounded-3xl overflow-hidden bg-[#050b0d] border border-white/[0.08]">
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />

          {/* Pine tree ridge silhouette & cozy snow-roofed cabin matching screenshot */}
          <svg viewBox="0 0 800 180" preserveAspectRatio="none" className="absolute bottom-0 left-0 right-0 w-full h-32 pointer-events-none z-[2]" aria-hidden="true">
            <path d="M0 180 L0 128 L26 88 L46 122 L68 78 L96 125 L118 90 L146 128 L174 84 L202 126 L228 96 L256 128 L286 92 L314 130 L344 90 L376 132 L410 95 L446 134 L484 100 L520 132 L556 96 L592 134 L630 88 L666 126 L702 82 L738 124 L772 86 L800 122 L800 180 Z" fill="#0d2b20" opacity="0.88" />
            <path d="M0 180 L0 144 L36 108 L68 140 L102 104 L138 142 L176 102 L212 140 L252 108 L290 144 L334 110 L378 146 L420 112 L462 148 L508 114 L554 146 L598 106 L640 142 L680 100 L724 142 L764 106 L800 142 L800 180 Z" fill="#091b14" />
            {/* Cozy snow cabin */}
            <g transform="translate(534, 128)">
              <rect x="6" y="14" width="38" height="22" fill="#1b2626" />
              <path d="M0 16 L25 0 L50 16 Z" fill="#d7e1e8" />
              <rect x="13" y="21" width="9" height="8" rx="1" fill="#fbbf24" opacity="0.92" />
              <rect x="28" y="21" width="9" height="8" rx="1" fill="#fbbf24" opacity="0.78" />
            </g>
          </svg>

          {/* GPU-composited Rocket Sprite */}
          {phase !== 'waiting' && (
            <div
              ref={rocketRef}
              className="absolute top-0 left-0 pointer-events-none z-[4] will-change-transform"
              style={{transform: 'translate3d(120px, 220px, 0) translate(-50%, -50%) rotate(-32deg)'}}
            >
              <svg viewBox="0 0 110 110" className="w-24 h-24 sm:w-28 sm:h-28 drop-shadow-[0_10px_28px_rgba(25,240,164,0.28)]">
                {phase === 'flying' && (
                  <g className="animate-flame">
                    <path d="M44 76 L55 104 L66 76 Z" fill="#f97316" />
                    <path d="M48 76 L55 95 L62 76 Z" fill="#fde047" />
                  </g>
                )}
                <path d="M38 56 L19 76 L40 72 Z" fill="#94a3b8" />
                <path d="M72 56 L91 76 L70 72 Z" fill="#94a3b8" />
                <path d="M55 10 C75 26 75 60 68 76 L42 76 C35 60 35 26 55 10 Z" fill="#e6ecf1" />
                <path d="M55 10 C64 26 64 60 61 76 L42 76 C35 60 35 26 55 10 Z" fill="#cbd5e1" opacity="0.55" />
                <ellipse cx="55" cy="40" rx="11" ry="13" fill="#0f172a" stroke="#64748b" strokeWidth="2.6" />
                <ellipse cx="52" cy="36" rx="5.5" ry="7.5" fill="#38bdf8" opacity="0.72" />
                <text x="55" y="64" textAnchor="middle" fontSize="13" fontWeight="900" fill={phase === 'crashed' ? '#ef4444' : '#0f172a'}>
                  V
                </text>
              </svg>
            </div>
          )}

          {/* Central Readout */}
          <div className="relative z-[5] h-full flex flex-col items-center justify-center px-4 pointer-events-none">
            {phase === 'waiting' && (
              <div className="text-center">
                <p className="font-display text-6xl sm:text-7xl font-extrabold text-white drop-shadow-[0_0_26px_rgba(255,255,255,0.5)] tabular-nums">
                  {countdown}
                </p>
                <p className="text-xs font-semibold text-emerald-200/80 mt-2">
                  Запуск 60 FPS · раунд #{roundNum}
                </p>
              </div>
            )}
            {phase === 'flying' && (
              <div className="text-center">
                <p className="font-display text-5xl sm:text-6xl font-extrabold text-white tabular-nums drop-shadow-[0_0_28px_rgba(25,240,164,0.45)]">
                  <span ref={multTextRef}>{multiplier.toFixed(2)}</span>
                  <span className="text-[#19f0a4]">x</span>
                </p>
                {activeBet && !cashedOutAt && (
                  <p className="text-sm font-bold text-[#19f0a4] mt-1.5 tabular-nums">
                    Забрать сейчас: +{formatStars(round2(activeBet * multiplier))} Stars
                  </p>
                )}
                {cashedOutAt && (
                  <p className="text-sm font-bold text-amber-300 mt-1.5 tabular-nums">
                    Вы забрали на {cashedOutAt.toFixed(2)}x
                  </p>
                )}
              </div>
            )}
            {phase === 'crashed' && (
              <div className="text-center">
                <p className="font-display text-5xl sm:text-6xl font-extrabold text-white tabular-nums">
                  {multiplier.toFixed(2)}
                  <span className="text-[#ef4444]">x</span>
                </p>
                <p className="text-sm font-bold text-red-400 mt-1.5">Улетела · раунд завершён</p>
              </div>
            )}
          </div>
        </div>

        {/* History Chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          <div className="w-8 h-8 rounded-full bg-white/[0.06] flex items-center justify-center text-[#8b9a9e] shrink-0">
            <Clock className="w-3.5 h-3.5" />
          </div>
          {history.map((val, idx) => (
            <span
              key={`${val}-${idx}`}
              className={`h-8 px-3 rounded-full border text-xs font-bold tabular-nums flex items-center shrink-0 ${historyColor(val)}`}
            >
              {val.toFixed(2)}x
            </span>
          ))}
        </div>

        {/* Bet panel */}
        <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 space-y-3.5">
          <p className="text-center text-sm text-[#8b9a9e]">
            {phase === 'flying' ? 'Введите сумму следующей ставки' : 'Введите сумму ставки'}
          </p>

          <div className="flex flex-col items-center">
            <div className="flex items-center gap-2">
              <StarGlyph className="w-5 h-5 text-white" />
              <input
                type="number"
                min={1}
                value={betInput}
                onChange={(e) => setBetInput(e.target.value)}
                className="w-28 bg-transparent text-center text-3xl font-extrabold text-white tabular-nums focus:outline-none"
                aria-label="Сумма ставки"
              />
            </div>
            <span className="text-xs text-[#8b9a9e] tabular-nums">≈ ${(betNum * 0.015).toFixed(2)}</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setBetInput(String(Math.max(10, betNum - 10)))}
              className="h-11 rounded-2xl bg-[#172023] hover:bg-[#212c30] text-sm font-bold text-white cursor-pointer"
            >
              −10
            </button>
            <button
              type="button"
              onClick={() => setBetInput(String(Math.min(Math.max(10, Math.floor(balance)), betNum + 50)))}
              className="h-11 rounded-2xl bg-[#172023] hover:bg-[#212c30] text-sm font-bold text-white cursor-pointer"
            >
              +50
            </button>
            <button
              type="button"
              onClick={() => setBetInput(String(Math.max(10, Math.floor(balance))))}
              className="h-11 rounded-2xl bg-[#172023] hover:bg-[#212c30] text-sm font-bold text-white cursor-pointer"
            >
              MAX
            </button>
          </div>

          <div className="h-12 px-4 rounded-2xl bg-[#172023] flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-[#8b9a9e]">Автовывод</span>
            <div className="flex items-center gap-3">
              {autoEnabled && (
                <input
                  type="number"
                  step="0.1"
                  min="1.1"
                  value={autoTarget}
                  onChange={(e) => setAutoTarget(e.target.value)}
                  className="w-16 h-8 rounded-lg bg-[#0d1214] border border-white/10 text-center text-sm font-bold text-[#19f0a4] tabular-nums focus:outline-none"
                />
              )}
              <button
                type="button"
                onClick={() => setAutoEnabled((v) => !v)}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center cursor-pointer ${
                  autoEnabled ? 'bg-[#19f0a4] justify-end' : 'bg-white/15 justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-white shadow" />
              </button>
            </div>
          </div>

          {phase === 'flying' && activeBet && !cashedOutAt ? (
            <button
              type="button"
              onClick={() => handleCashout()}
              className="btn-shimmer w-full h-13 rounded-2xl bg-gradient-to-r from-[#f59e0b] to-[#fbbf24] text-[#221200] font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <StarGlyph className="w-4 h-4" />
              <span>Забрать {formatStars(round2(activeBet * multiplier))} Stars ({multiplier.toFixed(2)}x)</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={placeBet}
              className={`btn-shimmer w-full h-13 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer ${
                queuedBet !== null
                  ? 'bg-amber-500/20 border border-amber-400/40 text-amber-200'
                  : 'emerald-cta'
              }`}
            >
              <StarGlyph className="w-4 h-4" />
              <span>
                {queuedBet !== null ? `Отменить ставку (${formatStars(queuedBet)} Stars)` : 'Сделать ставку'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Live Participants */}
      <div className="lg:col-span-4 rounded-3xl bg-[#101618] border border-white/[0.07] p-4">
        <div className="flex items-center justify-between mb-3.5">
          <h3 className="text-base font-bold text-white">Список участников</h3>
          <span className="text-xs text-[#8b9a9e] flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {phase === 'waiting' ? 'Ожидание' : phase === 'flying' ? 'Полёт' : 'Итоги'}
          </span>
        </div>

        <div className="space-y-2 max-h-[380px] overflow-y-auto pr-0.5">
          {participants.map((p) => {
            const won = Boolean(p.cashedAt);
            const lost = phase === 'crashed' && !p.cashedAt;
            return (
              <div
                key={p.id}
                className={`rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2.5 ${
                  p.isMe ? 'bg-[#19f0a4]/10 border border-[#19f0a4]/25' : 'bg-[#161e21]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${p.color} flex items-center justify-center text-xs font-extrabold text-white shrink-0`}>
                    {p.initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate">{p.name}</p>
                    <div className="flex items-center gap-1.5 text-xs tabular-nums">
                      <span className="text-[#8b9a9e] flex items-center gap-0.5">
                        <StarGlyph className="w-3 h-3" />
                        {formatStars(p.bet)}
                      </span>
                      {won && <span className="text-[#19f0a4] font-bold">{p.cashedAt?.toFixed(2)}x</span>}
                      {lost && <span className="text-red-400 font-bold">краш</span>}
                    </div>
                  </div>
                </div>
                <div className={`text-sm font-extrabold tabular-nums shrink-0 flex items-center gap-1 ${won ? 'text-[#19f0a4]' : lost ? 'text-red-400' : 'text-white'}`}>
                  <StarGlyph className="w-3.5 h-3.5" />
                  <span>{won ? formatStars(round2(p.bet * (p.cashedAt || 1))) : formatStars(p.bet)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
