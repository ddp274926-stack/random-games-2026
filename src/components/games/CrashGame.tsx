import {useCallback, useEffect, useRef, useState} from 'react';
import {Clock} from 'lucide-react';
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
  rtpPct?: number;
  spendStars: (amount: number, title: string, subtitle: string) => boolean;
  creditWin: (amount: number, title: string, subtitle: string) => void;
  showToast: (text: string, tone?: 'emerald' | 'gold' | 'red') => void;
}

function generateCrashPoint(rtpPct = 94): number {
  const safeRtp = Math.min(99, Math.max(50, Number(rtpPct) || 94)) / 100;
  const r = Math.random();
  if (r < Math.max(0.02, 1 - safeRtp)) return round2(1.0 + Math.random() * 0.08);
  const raw = safeRtp / Math.max(0.04, 1 - r);
  return round2(Math.min(25, Math.max(1.02, raw)));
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
  rtpPct = 94,
  spendStars,
  creditWin,
  showToast,
}: CrashGameProps) {
  const [phase, setPhase] = useState<Phase>('waiting');
  const [countdown, setCountdown] = useState(5);
  const [multiplier, setMultiplier] = useState(1.0);
  const [history, setHistory] = useState<number[]>([1.34, 3.15, 4.10, 4.99, 1.44, 12.62, 1.85]);
  const [betInput, setBetInput] = useState('10');
  const [autoEnabled, setAutoEnabled] = useState(false);
  const [autoTarget, setAutoTarget] = useState('2.00');
  const [queuedBet, setQueuedBet] = useState<number | null>(null);
  const [activeBet, setActiveBet] = useState<number | null>(null);
  const [cashedOutAt, setCashedOutAt] = useState<number | null>(null);
  const [roundNum, setRoundNum] = useState(8813);
  const [participants, setParticipants] = useState<Participant[]>([]);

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
  const rtpRef = useRef(rtpPct);
  const flightStartRef = useRef(0);
  const lastUiSyncRef = useRef(0);
  const rocketPosRef = useRef({x: 0.44, y: 0.62});

  phaseRef.current = phase;
  rtpRef.current = rtpPct;
  roundNumRef.current = roundNum;
  soundRef.current = soundEnabled;
  queuedRef.current = queuedBet;

  useEffect(() => {
    autoEnabledRef.current = autoEnabled;
    autoTargetRef.current = Math.max(1.05, parseFloat(autoTarget) || 2.0);
  }, [autoEnabled, autoTarget]);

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
    [creditWin, showToast],
  );

  // Dedicated 60FPS canvas loop for aurora curtains, stars, laser trajectory & billowing thruster sparks
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stars = Array.from({length: 56}, (_, i) => ({
      x: ((i * 73.13) % 100) / 100,
      y: ((i * 39.71) % 68) / 100,
      r: i % 5 === 0 ? 1.7 : i % 2 === 0 ? 1.1 : 0.75,
      phase: i * 0.9,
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
      const rect = canvas.getBoundingClientRect();
      const w = rect.width || 360;
      const h = rect.height || 260;

      // Deep space-night background
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#04090b');
      sky.addColorStop(0.5, '#050d0e');
      sky.addColorStop(1, '#061310');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Vertical glowing Northern Lights curtains matching Screenshot 193556
      ctx.save();
      for (let b = 0; b < 3; b++) {
        const yBase = h * (0.04 + b * 0.08);
        const curtainH = h * (0.28 + b * 0.05);
        const grad = ctx.createLinearGradient(0, yBase, 0, yBase + curtainH);
        if (b === 0) {
          grad.addColorStop(0, 'rgba(16, 185, 129, 0.04)');
          grad.addColorStop(0.32, 'rgba(20, 224, 158, 0.28)');
          grad.addColorStop(0.7, 'rgba(45, 212, 191, 0.14)');
          grad.addColorStop(1, 'rgba(4, 12, 14, 0)');
        } else if (b === 1) {
          grad.addColorStop(0, 'rgba(6, 182, 212, 0.03)');
          grad.addColorStop(0.4, 'rgba(45, 212, 191, 0.20)');
          grad.addColorStop(1, 'rgba(4, 12, 14, 0)');
        } else {
          grad.addColorStop(0, 'rgba(52, 211, 153, 0.02)');
          grad.addColorStop(0.45, 'rgba(16, 185, 129, 0.15)');
          grad.addColorStop(1, 'rgba(4, 12, 14, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (let x = 0; x <= w; x += 20) {
          const wave = Math.sin(x * 0.011 + t * (0.35 + b * 0.14) + b * 1.4) * (12 + b * 5);
          ctx.lineTo(x, yBase + wave);
        }
        ctx.lineTo(w, yBase + curtainH);
        ctx.lineTo(0, yBase + curtainH);
        ctx.closePath();
        ctx.fill();
      }
      // Subtle vertical aurora shimmer rays
      for (let rIdx = 0; rIdx < 7; rIdx++) {
        const rayX = w * (0.08 + rIdx * 0.14 + Math.sin(t * 0.22 + rIdx) * 0.025);
        const rayGrad = ctx.createLinearGradient(rayX, 0, rayX, h * 0.42);
        rayGrad.addColorStop(0, 'rgba(45, 212, 191, 0)');
        rayGrad.addColorStop(0.45, `rgba(25, 240, 164, ${(0.05 + 0.04 * Math.sin(t + rIdx)).toFixed(3)})`);
        rayGrad.addColorStop(1, 'rgba(4, 12, 14, 0)');
        ctx.fillStyle = rayGrad;
        ctx.fillRect(rayX - 18, 0, 36, h * 0.42);
      }
      ctx.restore();

      // Twinkling stars
      for (const s of stars) {
        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.7 + s.phase));
        ctx.fillStyle = `rgba(226, 252, 245, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      const curPhase = phaseRef.current;

      if (curPhase === 'waiting') {
        // Gentle hovering rocket at launch position with glowing cyan guide beam preview
        const rx = 0.40;
        const ry = 0.65 + Math.sin(t * 2.4) * 0.012;
        rocketPosRef.current = {x: rx, y: ry};

        if (rocketRef.current) {
          rocketRef.current.style.transform = `translate3d(${rx * w}px, ${ry * h}px, 0) translate(-50%, -50%) rotate(${Math.sin(t * 1.8) * 1.4}deg)`;
        }

        // Subtle cyan launch laser beam from bottom-left into thruster
        ctx.save();
        const beamGrad = ctx.createLinearGradient(w * 0.17, h * 0.96, rx * w - 26, ry * h + 28);
        beamGrad.addColorStop(0, 'rgba(6, 182, 212, 0.08)');
        beamGrad.addColorStop(0.55, 'rgba(34, 211, 238, 0.55)');
        beamGrad.addColorStop(1, 'rgba(25, 240, 164, 0.85)');
        ctx.shadowColor = 'rgba(34, 211, 238, 0.45)';
        ctx.shadowBlur = 10;
        ctx.strokeStyle = beamGrad;
        ctx.lineWidth = 2.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(w * 0.17, h * 0.96);
        ctx.lineTo(rx * w - 26, ry * h + 28);
        ctx.stroke();
        ctx.restore();
      } else if (curPhase === 'flying') {
        const elapsed = (now - flightStartRef.current) / 1000;
        const m = Math.max(1.0, Math.pow(Math.E, 0.165 * elapsed));
        multRef.current = round2(m);

        // Smooth ascent across hero viewport matching reference rocket spot
        const prog = 1 - Math.exp(-elapsed * 0.34);
        const rx = 0.41 + prog * 0.25;
        const ry = 0.65 - prog * 0.22 + Math.sin(t * 6.5) * 0.008;
        rocketPosRef.current = {x: rx, y: ry};

        if (multTextRef.current) {
          multTextRef.current.textContent = m.toFixed(2);
        }

        if (rocketRef.current) {
          const angle = -4 + prog * 6 + Math.sin(t * 7) * 1.4;
          rocketRef.current.style.transform = `translate3d(${rx * w}px, ${ry * h}px, 0) translate(-50%, -50%) rotate(${angle}deg)`;
        }

        // Nozzle coordinates aligned with diagonal rocket tail (bottom-left of sprite)
        const nozX = rx * w - 34;
        const nozY = ry * h + 34;
        for (let i = 0; i < 3; i++) {
          sparksRef.current.push({
            x: nozX + (Math.random() * 10 - 5),
            y: nozY + (Math.random() * 10 - 5),
            vx: -72 - Math.random() * 60,
            vy: 64 + Math.random() * 52,
            life: 0,
            maxLife: 0.4 + Math.random() * 0.26,
            size: i === 2 ? 2.2 : 3.2 + Math.random() * 4.2,
            color: i === 0 ? '#ea580c' : i === 1 ? '#facc15' : '#4ade80',
          });
        }

        // Razor-sharp diagonal neon cyan laser trail matching Screenshot 193556
        ctx.save();
        const trailGrad = ctx.createLinearGradient(w * 0.14, h * 0.96, nozX, nozY);
        trailGrad.addColorStop(0, 'rgba(6, 182, 212, 0.05)');
        trailGrad.addColorStop(0.5, 'rgba(34, 211, 238, 0.65)');
        trailGrad.addColorStop(1, 'rgba(45, 212, 191, 0.95)');
        ctx.shadowColor = 'rgba(34, 211, 238, 0.6)';
        ctx.shadowBlur = 12;
        ctx.strokeStyle = trailGrad;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(w * 0.14, h * 0.96);
        ctx.quadraticCurveTo(
          (w * 0.14 + nozX) * 0.52,
          (h * 0.96 + nozY) * 0.54,
          nozX,
          nozY,
        );
        ctx.stroke();
        ctx.restore();

        if (now - lastUiSyncRef.current > 95) {
          lastUiSyncRef.current = now;
          const mRounded = round2(m);
          setMultiplier(mRounded);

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
          for (let i = 0; i < 28; i++) {
            const ang = (Math.PI * 2 * i) / 28 + Math.random() * 0.2;
            const spd = 65 + Math.random() * 145;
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
        rocketRef.current.style.transform = `translate3d(${x * w}px, ${y * h}px, 0) translate(-50%, -50%) rotate(18deg) scale(0.92)`;
      }

      // Render & step sparks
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
          crashPointRef.current = generateCrashPoint(rtpRef.current);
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
        setParticipants([]);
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
        {/* Aurora Night Sky + Pine Forest Horizon + 3D Capsule Astronaut Rocket */}
        <div className="relative h-[268px] sm:h-[318px] rounded-3xl overflow-hidden bg-[#04090b] border border-white/[0.08]">
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />

          {/* Crisp two-tone dark pine silhouettes at horizon matching reference */}
          <svg
            viewBox="0 0 800 130"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 right-0 w-full h-24 pointer-events-none z-[2]"
            aria-hidden="true"
          >
            <path
              d="M0 130 L0 88 L16 56 L30 82 L48 48 L66 80 L84 52 L102 82 L120 46 L140 80 L158 54 L176 84 L196 50 L216 84 L236 58 L256 86 L278 54 L300 88 L322 58 L346 88 L370 60 L394 88 L420 58 L444 88 L468 56 L494 86 L518 52 L542 84 L566 50 L592 84 L616 46 L642 82 L666 48 L692 82 L716 44 L742 80 L768 48 L788 78 L800 72 L800 130 Z"
              fill="#0a2319"
              opacity="0.92"
            />
            <path
              d="M0 130 L0 98 L22 70 L44 96 L68 62 L92 96 L116 68 L142 98 L168 66 L194 98 L222 70 L248 100 L278 72 L308 100 L338 74 L368 102 L400 72 L432 100 L464 70 L494 98 L526 68 L556 98 L586 64 L616 96 L648 64 L678 96 L708 62 L738 96 L770 66 L800 94 L800 130 Z"
              fill="#06140f"
            />
          </svg>

          {/* GPU-composited 3D Silver-White Astronaut Capsule Rocket matching Screenshot 193556 */}
          <div
            ref={rocketRef}
            className="absolute top-0 left-0 pointer-events-none z-[4] will-change-transform"
            style={{transform: 'translate3d(150px, 180px, 0) translate(-50%, -50%)'}}
          >
            <svg
              viewBox="0 0 180 180"
              className="w-36 h-36 sm:w-44 sm:h-44 drop-shadow-[0_12px_30px_rgba(34,211,238,0.28)]"
            >
              <defs>
                <linearGradient id="hullMetal" x1="25%" y1="15%" x2="85%" y2="85%">
                  <stop offset="0%" stopColor="#f8fafc" />
                  <stop offset="40%" stopColor="#cbd5e1" />
                  <stop offset="76%" stopColor="#64748b" />
                  <stop offset="100%" stopColor="#334155" />
                </linearGradient>
                <linearGradient id="hullRim" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#e2e8f0" />
                  <stop offset="100%" stopColor="#475569" />
                </linearGradient>
                <linearGradient id="finDark" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#475569" />
                  <stop offset="55%" stopColor="#1e293b" />
                  <stop offset="100%" stopColor="#0f172a" />
                </linearGradient>
                <radialGradient id="plumeCore" cx="50%" cy="50%" r="55%">
                  <stop offset="0%" stopColor="#fef08a" />
                  <stop offset="45%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#ea580c" />
                </radialGradient>
                <filter id="cashGlow" x="-40%" y="-40%" width="180%" height="180%">
                  <feGaussianBlur stdDeviation="2.4" result="b" />
                  <feMerge>
                    <feMergeNode in="b" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Floating glowing emerald cash bills orbiting the capsule */}
              <g filter="url(#cashGlow)">
                <g transform="translate(65 44) rotate(22)">
                  <rect width="15" height="8.5" rx="1.6" fill="#4ade80" stroke="#bbf7d0" strokeWidth="0.6" />
                  <rect x="4" y="2.2" width="7" height="4" rx="0.8" fill="#15803d" opacity="0.65" />
                </g>
                <g transform="translate(124 44) rotate(12)">
                  <rect width="15" height="8.5" rx="1.6" fill="#22c55e" stroke="#bbf7d0" strokeWidth="0.6" />
                  <rect x="4" y="2.2" width="7" height="4" rx="0.8" fill="#14532d" opacity="0.65" />
                </g>
                <g transform="translate(132 104) rotate(68)">
                  <rect width="16" height="9" rx="1.8" fill="#4ade80" stroke="#bbf7d0" strokeWidth="0.6" />
                  <rect x="4.5" y="2.4" width="7" height="4.2" rx="0.8" fill="#166534" opacity="0.65" />
                </g>
                <g transform="translate(52 100) rotate(-32)">
                  <rect width="13" height="7.5" rx="1.5" fill="#22c55e" stroke="#bbf7d0" strokeWidth="0.6" />
                </g>
                <g transform="translate(96 138) rotate(-8)">
                  <rect width="12" height="7" rx="1.5" fill="#4ade80" stroke="#bbf7d0" strokeWidth="0.6" />
                </g>
              </g>

              {/* Diagonal Rocket Oriented 45° Up-Right Matching Reference Screenshot */}
              <g transform="translate(90 90) rotate(45) translate(-90 -90)">
                {/* Glowing Volumetric Orange-Yellow Cloud Exhaust Plume */}
                <g className={phase === 'flying' ? 'animate-flame' : 'opacity-80'}>
                  <circle cx="90" cy="146" r="14" fill="#ea580c" opacity="0.45" />
                  <circle cx="81" cy="141" r="10.5" fill="#f97316" opacity="0.92" />
                  <circle cx="99" cy="141" r="10.5" fill="#f97316" opacity="0.92" />
                  <circle cx="90" cy="145" r="11" fill="#f97316" />
                  <circle cx="90" cy="136" r="10" fill="url(#plumeCore)" />
                  <circle cx="85" cy="131" r="6" fill="#fef08a" opacity="0.9" />
                  <circle cx="95" cy="131" r="6" fill="#fef08a" opacity="0.9" />
                </g>

                {/* Rear Thruster Bell */}
                <path
                  d="M78 122 L102 122 L106 130 L74 130 Z"
                  fill="#0f172a"
                  stroke="#475569"
                  strokeWidth="1.2"
                />

                {/* Left & Right Swept Dark Graphite Tail Fins */}
                <path
                  d="M66 98 C50 108 42 122 44 136 L68 122 Z"
                  fill="url(#finDark)"
                  stroke="#64748b"
                  strokeWidth="1.1"
                />
                <path
                  d="M114 98 C130 108 138 122 136 136 L112 122 Z"
                  fill="url(#finDark)"
                  stroke="#64748b"
                  strokeWidth="1.1"
                />

                {/* Sleek Bullet-Capsule Fuselage */}
                <path
                  d="M90 22 C116 42 120 82 110 123 L70 123 C60 82 64 42 90 22 Z"
                  fill="url(#hullMetal)"
                  stroke="#94a3b8"
                  strokeWidth="1"
                />

                {/* Fuselage Panel Seam Rings */}
                <path
                  d="M71 48 Q90 54 109 48"
                  fill="none"
                  stroke="#475569"
                  strokeWidth="1.3"
                  opacity="0.55"
                />
                <path
                  d="M67 98 Q90 104 113 98"
                  fill="none"
                  stroke="#475569"
                  strokeWidth="1.3"
                  opacity="0.55"
                />

                {/* Specular Metallic Highlight along Upper-Left Edge */}
                <path
                  d="M84 29 C72 48 69 78 74 112"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  opacity="0.55"
                />

                {/* Circular Porthole Bezel + Astronaut Pilot in Dark Helmet & Glowing Cyan Visor */}
                <circle cx="90" cy="70" r="19.5" fill="url(#hullRim)" stroke="#334155" strokeWidth="1.4" />
                <circle cx="90" cy="70" r="15" fill="#0b1120" stroke="#1e293b" strokeWidth="1.5" />
                {/* Pilot Suit Shoulders */}
                <path
                  d="M78 81 C80 74 100 74 102 81 A14.5 14.5 0 0 1 78 81 Z"
                  fill="#e2e8f0"
                />
                {/* Astronaut Spherical Dark Helmet */}
                <circle cx="90" cy="67" r="9.5" fill="#1e293b" stroke="#64748b" strokeWidth="1" />
                <ellipse cx="90" cy="66.5" rx="7.6" ry="5.6" fill="#020617" />
                {/* Glowing Neon-Cyan Visor Highlight */}
                <path
                  d="M83.8 64.5 Q90 61 96.2 64.5"
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <circle cx="86" cy="65.2" r="1" fill="#a5f3fc" />

                {/* Bold Tail Emblem "X" */}
                <path
                  d="M84 106 L96 118 M96 106 L84 118"
                  stroke={phase === 'crashed' ? '#ef4444' : '#1e293b'}
                  strokeWidth="3.4"
                  strokeLinecap="round"
                />
              </g>
            </svg>
          </div>

          {/* Central Multiplier Readout Positioned Above Rocket Matching Screenshot */}
          <div className="relative z-[5] h-full flex flex-col items-center justify-start pt-10 sm:pt-12 px-4 pointer-events-none">
            {phase === 'waiting' && (
              <div className="text-center">
                <p className="font-display text-5xl sm:text-6xl font-black text-white drop-shadow-[0_0_24px_rgba(34,211,238,0.45)] tabular-nums leading-none">
                  {countdown}
                  <span className="text-[#22d3ee]">с</span>
                </p>
                <p className="text-[11px] font-semibold text-emerald-200/80 mt-1.5">
                  Старт раунда #{roundNum}
                </p>
              </div>
            )}
            {phase === 'flying' && (
              <div className="text-center">
                <p className="font-display text-[44px] sm:text-6xl font-black text-white tabular-nums leading-none drop-shadow-[0_0_24px_rgba(34,211,238,0.45)]">
                  <span ref={multTextRef}>{multiplier.toFixed(2)}</span>
                  <span className="text-[#22d3ee]">x</span>
                </p>
                {activeBet && !cashedOutAt && (
                  <p className="text-xs sm:text-sm font-bold text-[#19f0a4] mt-1.5 tabular-nums">
                    Забрать сейчас: +{formatStars(round2(activeBet * multiplier))} Stars
                  </p>
                )}
                {cashedOutAt && (
                  <p className="text-xs sm:text-sm font-bold text-amber-300 mt-1.5 tabular-nums">
                    Вы забрали на {cashedOutAt.toFixed(2)}x
                  </p>
                )}
              </div>
            )}
            {phase === 'crashed' && (
              <div className="text-center">
                <p className="font-display text-[44px] sm:text-6xl font-black text-white tabular-nums leading-none">
                  {multiplier.toFixed(2)}
                  <span className="text-[#ef4444]">x</span>
                </p>
                <p className="text-xs sm:text-sm font-bold text-red-400 mt-1.5">
                  Улетела · раунд завершён
                </p>
              </div>
            )}
          </div>
        </div>

        {/* History Chips matching Screenshot 193556 */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          <span className="h-8 px-3 rounded-full bg-[#0e2d3b] border border-cyan-400/35 text-xs font-extrabold text-[#22d3ee] tabular-nums flex items-center gap-1.5 shrink-0">
            <Clock className="w-3.5 h-3.5" />
            {phase === 'flying' ? `${multiplier.toFixed(2)}x` : `${countdown}с`}
          </span>
          {history.map((val, idx) => (
            <span
              key={`${val}-${idx}`}
              className={`h-8 px-3 rounded-full border text-xs font-bold tabular-nums flex items-center shrink-0 ${historyColor(val)}`}
            >
              {val.toFixed(2)}x
            </span>
          ))}
        </div>

        {/* Bet panel matching Screenshot 193556 */}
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
          {participants.length === 0 ? (
            <div className="rounded-2xl bg-[#161e21] px-4 py-8 text-center text-xs text-[#8b9a9e]">
              Ожидание ставок
            </div>
          ) : (
            participants.map((p) => {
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
            })
          )}
        </div>
      </div>
    </div>
  );
}
