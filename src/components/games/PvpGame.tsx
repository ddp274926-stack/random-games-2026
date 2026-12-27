import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {Check, Clock, Copy, Lock, Play, ShieldCheck} from 'lucide-react';
import {formatStars, round2} from '../../store/useGameStore';
import {getOrCreateClientId} from '../../utils/clientId';
import {soundFX} from '../../utils/sound';
import {StarGlyph} from '../GiftIcon';
import {ModalShell} from '../Modals';
import {type MiniGameProps} from './UfcGame';

type PvpMode = 'roulette' | 'hockey';
type HockeySubMode = 'free' | 'team';
type PvpPhase = 'waiting' | 'spinning' | 'winner';

export interface PvpWheelProps extends MiniGameProps {
  userName?: string;
  userHandle?: string;
  tgUserId?: number | null;
}

interface PvpParticipant {
  id: string;
  clientId?: string;
  name: string;
  handle?: string;
  initials: string;
  amount: number;
  color: string;
  team: 'red' | 'blue';
  isUser?: boolean;
}

interface ServerPvpRoom {
  key: string;
  mode: PvpMode;
  subMode: HockeySubMode;
  phase: PvpPhase;
  roundId: number;
  participants: Array<{
    id: string;
    clientId: string;
    name: string;
    handle: string;
    initials: string;
    amount: number;
    color: string;
    team: 'red' | 'blue';
  }>;
  bank: number;
  winnerId: string | null;
  winnerName: string | null;
  winnerColor: string | null;
  winnerBank: number;
  drawSeed: number;
  roundHash: string;
  spinStartAt: number;
  winnerUntilAt: number;
}

interface PvpHistoryEntry {
  id: number;
  timestamp: string;
  mode: PvpMode;
  bank: number;
  winnerName: string;
  winnerColor: string;
  chance: number;
  hash: string;
  participants: number;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  participant: PvpParticipant;
}

interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

const SLICE_PALETTE = [
  '#19f0a4', // neon emerald
  '#ec4899', // vibrant magenta
  '#facc15', // gold yellow
  '#06b6d4', // cyan
  '#8b5cf6', // violet
  '#f97316', // orange
];

const HOCKEY_PALETTE = [
  '#8b1866', // deep magenta
  '#9a6b13', // warm amber
  '#0e7490', // teal
  '#5b21b6', // royal purple
  '#9f1239', // crimson
  '#155e75', // deep cyan
];

// Neutral color zones used ONLY when user explicitly taps "Просмотр анимации"
const PREVIEW_ZONES: PvpParticipant[] = [
  {id: 'zone-1', name: 'Зона 1', initials: '1', amount: 35, color: '#ec4899', team: 'red'},
  {id: 'zone-2', name: 'Зона 2', initials: '2', amount: 28, color: '#facc15', team: 'blue'},
  {id: 'zone-3', name: 'Зона 3', initials: '3', amount: 22, color: '#06b6d4', team: 'red'},
  {id: 'zone-4', name: 'Зона 4', initials: '4', amount: 15, color: '#8b5cf6', team: 'blue'},
];

const RINK_W = 360;
const RINK_H = 248;
const RINK_PAD = 6;

function pseudoHash(seed: string): string {
  let h1 = 0xdeadbeef ^ seed.length;
  let h2 = 0x41c6ce57 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const part = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  return (
    part(h1) +
    part(h2) +
    part(h1 ^ h2) +
    part(Math.imul(h1, 31) ^ h2) +
    part(h1 + 17) +
    part(h2 + 43) +
    part(h1 ^ 0x9e3779b9) +
    part(h2 ^ 0x85ebca6b)
  );
}

function nowShort(): string {
  return new Date().toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

function computeTreemap(
  items: PvpParticipant[],
  x: number,
  y: number,
  w: number,
  h: number,
  gap = 5,
): Rect[] {
  if (items.length === 0) return [];
  if (items.length === 1) {
    return [{x, y, w, h, participant: items[0]}];
  }
  const total = items.reduce((s, p) => s + p.amount, 0) || 1;
  const half = total / 2;
  let acc = 0;
  let splitIdx = 1;
  for (let i = 0; i < items.length - 1; i++) {
    acc += items[i].amount;
    splitIdx = i + 1;
    if (acc >= half) break;
  }
  const leftItems = items.slice(0, splitIdx);
  const rightItems = items.slice(splitIdx);
  const ratio = leftItems.reduce((s, p) => s + p.amount, 0) / total;

  if (w >= h) {
    const lw = Math.max(24, (w - gap) * ratio);
    const rw = Math.max(24, w - gap - lw);
    return [
      ...computeTreemap(leftItems, x, y, lw, h, gap),
      ...computeTreemap(rightItems, x + lw + gap, y, rw, h, gap),
    ];
  }
  const lh = Math.max(24, (h - gap) * ratio);
  const rh = Math.max(24, h - gap - lh);
  return [
    ...computeTreemap(leftItems, x, y, w, lh, gap),
    ...computeTreemap(rightItems, x, y + lh + gap, w, rh, gap),
  ];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function PvpWheelGame({
  balance,
  soundEnabled,
  userName,
  userHandle,
  tgUserId,
  spendStars,
  creditWin,
  showToast,
}: PvpWheelProps) {
  const myClientId = useMemo(() => getOrCreateClientId(tgUserId), [tgUserId]);
  const [mode, setMode] = useState<PvpMode>('roulette');
  const [hockeySub, setHockeySub] = useState<HockeySubMode>('free');
  const [phase, setPhase] = useState<PvpPhase>('waiting');
  const [betInput, setBetInput] = useState<string>('10');
  const [roundId, setRoundId] = useState<number>(1001);
  const [serverHash, setServerHash] = useState<string>('');
  const [roomOnline, setRoomOnline] = useState<boolean>(true);
  const [betBusy, setBetBusy] = useState<boolean>(false);
  const [startBusy, setStartBusy] = useState<boolean>(false);
  // Zero fake bots — synced strictly with live shared server room
  const [participants, setParticipants] = useState<PvpParticipant[]>([]);
  const [previewActive, setPreviewActive] = useState(false);
  const [pointerPlayer, setPointerPlayer] = useState<PvpParticipant | null>(null);
  const [winner, setWinner] = useState<PvpParticipant | null>(null);
  const [history, setHistory] = useState<PvpHistoryEntry[]>([]);
  const [showFair, setShowFair] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);

  const rouletteCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hockeyCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const resetTimerRef = useRef<number | null>(null);
  const angleRef = useRef<number>(0);
  const lastSliceIdRef = useRef<string | null>(null);
  const soundRef = useRef(soundEnabled);
  const modeRef = useRef(mode);
  const hockeySubRef = useRef(hockeySub);
  const phaseRef = useRef<PvpPhase>(phase);
  const previewActiveRef = useRef(previewActive);
  const renderListRef = useRef<PvpParticipant[]>([]);
  const lastAnimatedKeyRef = useRef<string>('');
  const creditedRoundKeysRef = useRef<Set<string>>(new Set());
  const pollInFlightRef = useRef(false);
  const serverOffsetRef = useRef(0);
  const puckRef = useRef({
    x: RINK_W / 2,
    y: RINK_H / 2,
    vx: 4.1,
    vy: 3.1,
    trail: [] as Array<{x: number; y: number}>,
  });
  const camRef = useRef<CameraState>({x: RINK_W / 2, y: RINK_H / 2, zoom: 1});
  const sparksRef = useRef<Spark[]>([]);
  const winnerIdRef = useRef<string | null>(null);
  const participantsRef = useRef<PvpParticipant[]>(participants);
  const roundIdRef = useRef<number>(roundId);
  const roundHashRef = useRef<string>('');
  const creditWinRef = useRef(creditWin);
  const showToastRef = useRef(showToast);

  soundRef.current = soundEnabled;
  modeRef.current = mode;
  hockeySubRef.current = hockeySub;
  phaseRef.current = phase;
  previewActiveRef.current = previewActive;
  participantsRef.current = participants;
  roundIdRef.current = roundId;
  creditWinRef.current = creditWin;
  showToastRef.current = showToast;

  const activeList = previewActive ? PREVIEW_ZONES : participants;
  renderListRef.current = activeList;

  const roundHash = useMemo(
    () => serverHash || pseudoHash(`vortex-pvp-${roundId}-${mode}`),
    [serverHash, roundId, mode],
  );
  roundHashRef.current = roundHash;

  const sortedParticipants = useMemo(
    () => [...participants].sort((a, b) => b.amount - a.amount),
    [participants],
  );

  const totalBank = useMemo(
    () => participants.reduce((sum, p) => sum + p.amount, 0),
    [participants],
  );

  const userJoinedRound = useMemo(
    () => participants.some((p) => p.isUser),
    [participants],
  );

  const displayColor = useCallback(
    (p: PvpParticipant, idx: number) => {
      if (mode === 'hockey') {
        if (hockeySub === 'team') {
          return p.team === 'red' ? '#9f1239' : '#0e7490';
        }
        return HOCKEY_PALETTE[idx % HOCKEY_PALETTE.length];
      }
      return p.color || SLICE_PALETTE[idx % SLICE_PALETTE.length];
    },
    [mode, hockeySub],
  );

  const stopLoops = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => stopLoops(), [stopLoops]);

  const spawnSparks = useCallback((cx: number, cy: number, count = 16) => {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = 1.6 + Math.random() * 3.8;
      sparksRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 24 + Math.random() * 18,
      });
    }
  }, []);

  // Razor-sharp 60fps Canvas Roulette Wheel
  const renderRouletteFrame = useCallback((angleRad: number) => {
    const canvas = rouletteCanvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 256;
    if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const outerR = 114;
    const innerR = 54;
    const list = renderListRef.current;
    const bank = list.reduce((s, p) => s + p.amount, 0);

    ctx.beginPath();
    ctx.arc(cx, cy, outerR + 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();

    if (list.length === 0 || bank <= 0) {
      const g = ctx.createRadialGradient(cx - 24, cy - 30, 12, cx, cy, outerR);
      g.addColorStop(0, '#5efcc4');
      g.addColorStop(0.55, '#19f0a4');
      g.addColorStop(1, '#089a67');
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      if (lastSliceIdRef.current !== null) {
        lastSliceIdRef.current = null;
        setPointerPlayer(null);
      }
    } else {
      let start = angleRad - Math.PI / 2;
      const pointerNorm = ((-angleRad) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      let accAngle = 0;
      let underPointer: PvpParticipant = list[0];

      list.forEach((p, idx) => {
        const span = (p.amount / bank) * Math.PI * 2;
        const end = start + span;
        if (pointerNorm >= accAngle && pointerNorm < accAngle + span) {
          underPointer = p;
        }
        accAngle += span;

        const baseColor = p.color || SLICE_PALETTE[idx % SLICE_PALETTE.length];
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, outerR, start, end);
        ctx.closePath();
        ctx.fillStyle = baseColor;
        ctx.fill();

        if (list.length > 1) {
          ctx.strokeStyle = 'rgba(255,255,255,0.3)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        start = end;
      });

      const sheen = ctx.createLinearGradient(cx, cy - outerR, cx, cy + outerR);
      sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
      sheen.addColorStop(0.35, 'rgba(255,255,255,0.03)');
      sheen.addColorStop(0.75, 'rgba(0,0,0,0.06)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.26)');
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.fillStyle = sheen;
      ctx.fill();

      if (lastSliceIdRef.current !== underPointer.id) {
        if (phaseRef.current === 'spinning' && lastSliceIdRef.current !== null) {
          soundFX.tick(soundRef.current);
        }
        lastSliceIdRef.current = underPointer.id;
        setPointerPlayer(underPointer);
      }
    }

    ctx.beginPath();
    ctx.arc(cx, cy, outerR - 1, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, innerR + 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
    const innerGrad = ctx.createRadialGradient(cx, cy - 14, 6, cx, cy, innerR);
    innerGrad.addColorStop(0, '#1e272b');
    innerGrad.addColorStop(1, '#090d0f');
    ctx.fillStyle = innerGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }, []);

  // Razor-sharp 60fps Hockey Treemap Rink WITH smooth cinematic camera zoom-in & puck tracking
  const renderHockeyFrame = useCallback(
    (highlightWinnerId: string | null, winnerExpand = 0) => {
      const canvas = hockeyCanvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== RINK_W * dpr || canvas.height !== RINK_H * dpr) {
        canvas.width = RINK_W * dpr;
        canvas.height = RINK_H * dpr;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const pk = puckRef.current;
      const cam = camRef.current;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, RINK_W, RINK_H);

      // Outer rounded viewport clip
      drawRoundedRect(ctx, 0, 0, RINK_W, RINK_H, 20);
      ctx.fillStyle = '#070b0d';
      ctx.fill();
      ctx.clip();

      const list = [...renderListRef.current].sort((a, b) => b.amount - a.amount);

      // Apply camera zoom & pan transform tracking the puck into the winning zone
      ctx.save();
      ctx.translate(RINK_W / 2, RINK_H / 2);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.x, -cam.y);

      if (list.length === 0) {
        // Honest clean empty ice rink
        const iceGrad = ctx.createRadialGradient(
          RINK_W / 2,
          RINK_H / 2,
          20,
          RINK_W / 2,
          RINK_H / 2,
          RINK_W * 0.6,
        );
        iceGrad.addColorStop(0, '#122027');
        iceGrad.addColorStop(1, '#070b0d');
        ctx.fillStyle = iceGrad;
        ctx.fillRect(0, 0, RINK_W, RINK_H);

        // Subtle rink center line & face-off circle
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(RINK_W / 2, 16);
        ctx.lineTo(RINK_W / 2, RINK_H - 16);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(RINK_W / 2, RINK_H / 2, 42, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.font = '600 13px Manrope, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Ожидание игроков', RINK_W / 2, RINK_H / 2 + 64);
      } else {
        const rects = computeTreemap(
          list,
          RINK_PAD,
          RINK_PAD,
          RINK_W - RINK_PAD * 2,
          RINK_H - RINK_PAD * 2,
          5,
        );

        let underPuck: PvpParticipant | null = null;
        let winRect: Rect | null = null;

        rects.forEach((rect, idx) => {
          const isWin = highlightWinnerId === rect.participant.id;
          if (isWin) winRect = rect;

          const fill =
            hockeySubRef.current === 'team'
              ? rect.participant.team === 'red'
                ? '#881337'
                : '#0e7490'
              : HOCKEY_PALETTE[idx % HOCKEY_PALETTE.length];

          drawRoundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
          ctx.fillStyle = fill;
          ctx.fill();

          // Glossy bevel gradient
          const g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
          g.addColorStop(0, 'rgba(255,255,255,0.18)');
          g.addColorStop(0.5, 'rgba(255,255,255,0.02)');
          g.addColorStop(1, 'rgba(0,0,0,0.24)');
          ctx.fillStyle = g;
          ctx.fill();

          ctx.strokeStyle = isWin ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.14)';
          ctx.lineWidth = isWin ? 2.5 : 1;
          ctx.stroke();

          // Player avatar circle centered in zone
          const rcx = rect.x + rect.w / 2;
          const rcy = rect.y + rect.h / 2;
          const badgeR = Math.max(10, Math.min(18, Math.min(rect.w, rect.h) * 0.24));
          if (rect.w > 32 && rect.h > 32) {
            ctx.beginPath();
            ctx.arc(rcx, rcy, badgeR, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(7,11,13,0.72)';
            ctx.fill();
            ctx.strokeStyle = rect.participant.isUser ? '#19f0a4' : 'rgba(255,255,255,0.38)';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.font = `700 ${Math.round(badgeR * 0.72)}px Manrope, system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(rect.participant.initials, rcx, rcy + 0.5);
          }

          if (
            pk.x >= rect.x &&
            pk.x <= rect.x + rect.w &&
            pk.y >= rect.y &&
            pk.y <= rect.y + rect.h
          ) {
            underPuck = rect.participant;
          }
        });

        // Dramatic winner spotlight border expansion matching frames 8–9 of reference WebP
        if (winRect && winnerExpand > 0) {
          const wr = winRect as Rect;
          const ex = wr.x - winnerExpand * 4;
          const ey = wr.y - winnerExpand * 4;
          const ew = wr.w + winnerExpand * 8;
          const eh = wr.h + winnerExpand * 8;
          drawRoundedRect(ctx, ex, ey, ew, eh, 14);
          ctx.strokeStyle = `rgba(255,255,255,${0.85 * winnerExpand})`;
          ctx.lineWidth = 3;
          ctx.stroke();

          ctx.fillStyle = `rgba(255,255,255,${0.12 * winnerExpand})`;
          ctx.fill();
        }

        if (underPuck && lastSliceIdRef.current !== (underPuck as PvpParticipant).id) {
          lastSliceIdRef.current = (underPuck as PvpParticipant).id;
          setPointerPlayer(underPuck);
        }

        // Draw crisp frost trail behind moving puck
        pk.trail.forEach((pt, idx) => {
          const frac = (idx + 1) / (pk.trail.length + 1);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 12 * frac, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(224,242,254,${frac * 0.22})`;
          ctx.fill();
        });

        // Ice-spark burst particles on wall bounce / winner lock
        sparksRef.current = sparksRef.current.filter((sp) => {
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.vx *= 0.94;
          sp.vy *= 0.94;
          sp.life += 1;
          const a = 1 - sp.life / sp.maxLife;
          if (a <= 0) return false;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 2.2 * a + 0.6, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${a})`;
          ctx.fill();
          return true;
        });

        // Glossy black Hockey Puck with crisp snowflake emblem
        const puckR = 15;
        ctx.save();
        ctx.translate(pk.x, pk.y);
        ctx.beginPath();
        ctx.arc(0, 3, puckR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.52)';
        ctx.fill();

        const pg = ctx.createRadialGradient(-4, -5, 2, 0, 0, puckR);
        pg.addColorStop(0, '#4a555b');
        pg.addColorStop(0.6, '#12171a');
        pg.addColorStop(1, '#050708');
        ctx.beginPath();
        ctx.arc(0, 0, puckR, 0, Math.PI * 2);
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Crisp 6-point snowflake emblem inside puck
        ctx.strokeStyle = 'rgba(224,242,254,0.95)';
        ctx.lineWidth = 1.4;
        for (let a = 0; a < 3; a++) {
          const ang = (a * Math.PI) / 3;
          const dx = Math.cos(ang) * 6;
          const dy = Math.sin(ang) * 6;
          ctx.beginPath();
          ctx.moveTo(-dx, -dy);
          ctx.lineTo(dx, dy);
          ctx.stroke();
        }
        ctx.restore();

        // Crisp winner/pointer name pill right next to the puck in world space
        if (underPuck && (phaseRef.current === 'spinning' || phaseRef.current === 'winner')) {
          const label = (underPuck as PvpParticipant).name;
          const inv = 1 / Math.max(1, cam.zoom * 0.72);
          ctx.save();
          ctx.translate(pk.x, pk.y);
          ctx.scale(inv, inv);
          ctx.font = '700 11px Manrope, system-ui, sans-serif';
          const tw = ctx.measureText(label).width + 16;
          const lx = pk.x > RINK_W * 0.65 ? -tw - 16 : 16;
          const ly = -11;
          drawRoundedRect(ctx, lx, ly, tw, 22, 11);
          ctx.fillStyle = 'rgba(6,10,12,0.9)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.32)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, lx + 8, ly + 11.5);
          ctx.restore();
        }
      }

      ctx.restore(); // end camera transform

      // Subtle inner rink bevel frame
      drawRoundedRect(ctx, 0.5, 0.5, RINK_W - 1, RINK_H - 1, 20);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.restore();
    },
    [],
  );

  // Redraw idle frames whenever list/mode/submode changes (also deferred 1 frame on mode mount)
  useEffect(() => {
    if (phase === 'spinning') return;
    const draw = () => {
      if (mode === 'roulette') {
        renderRouletteFrame(angleRef.current);
      } else {
        renderHockeyFrame(winnerIdRef.current, phase === 'winner' ? 1 : 0);
      }
    };
    draw();
    const raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [participants, previewActive, mode, hockeySub, phase, renderRouletteFrame, renderHockeyFrame]);

  const mapServerParticipants = useCallback(
    (room: ServerPvpRoom): PvpParticipant[] =>
      (room.participants || []).map((p) => ({
        ...p,
        isUser: p.clientId === myClientId,
      })),
    [myClientId],
  );

  // Finalize round & smoothly pull camera back after showing winner
  const finalizeRound = useCallback(
    (chosen: PvpParticipant, isPreview: boolean, listOverride?: PvpParticipant[], roundIdOverride?: number, roundHashOverride?: string) => {
      const list = listOverride ?? renderListRef.current;
      const bank = list.reduce((s, p) => s + p.amount, 0);
      const rId = roundIdOverride ?? roundIdRef.current;
      const rHash = roundHashOverride ?? roundHashRef.current;
      const chance = bank > 0 ? round2((chosen.amount / bank) * 100) : 0;
      winnerIdRef.current = chosen.id;
      setWinner(chosen);
      setPointerPlayer(chosen);
      setPhase('winner');

      if (!isPreview) {
        const creditKey = `${modeRef.current}:${hockeySubRef.current}:${rId}`;
        if (!creditedRoundKeysRef.current.has(creditKey)) {
          creditedRoundKeysRef.current.add(creditKey);
          if (chosen.isUser || chosen.clientId === myClientId) {
            const payout = round2(bank);
            creditWinRef.current(
              payout,
              `Победа PVP ${modeRef.current === 'roulette' ? 'Рулетка' : 'Хоккей'}`,
              `Банк ${formatStars(bank)} Stars`,
            );
            soundFX.win(soundRef.current);
            showToastRef.current(`Победа! Забрали банк ${formatStars(payout)} Stars`, 'emerald');
          } else {
            soundFX.crash(soundRef.current);
          }
        }

        setHistory((prev) => {
          if (prev.some((h) => h.id === rId && h.mode === modeRef.current)) return prev;
          return [
            {
              id: rId,
              timestamp: nowShort(),
              mode: modeRef.current,
              bank,
              winnerName: chosen.name,
              winnerColor: chosen.color,
              chance,
              hash: rHash,
              participants: list.length,
            },
            ...prev.slice(0, 19),
          ];
        });
      } else {
        soundFX.win(soundRef.current);
      }

      // Smooth zoom-out back to full rink after winner showcase
      resetTimerRef.current = window.setTimeout(() => {
        const startCam = {...camRef.current};
        const t0 = performance.now();
        const pullBackMs = 520;

        const finishReset = () => {
          winnerIdRef.current = null;
          lastSliceIdRef.current = null;
          sparksRef.current = [];
          puckRef.current.trail = [];
          puckRef.current.x = RINK_W / 2;
          puckRef.current.y = RINK_H / 2;
          camRef.current = {x: RINK_W / 2, y: RINK_H / 2, zoom: 1};
          setWinner(null);
          setPointerPlayer(null);
          if (isPreview) {
            setPreviewActive(false);
            setPhase('waiting');
          }
        };

        const pull = (now: number) => {
          const t = Math.min(1, (now - t0) / pullBackMs);
          const e = easeInOutCubic(t);
          camRef.current = {
            x: startCam.x + (RINK_W / 2 - startCam.x) * e,
            y: startCam.y + (RINK_H / 2 - startCam.y) * e,
            zoom: startCam.zoom + (1 - startCam.zoom) * e,
          };
          if (modeRef.current === 'hockey') {
            renderHockeyFrame(winnerIdRef.current, 1 - e);
          }
          if (t < 1) {
            rafRef.current = requestAnimationFrame(pull);
          } else {
            finishReset();
          }
        };

        if (modeRef.current === 'hockey' && camRef.current.zoom > 1.02) {
          rafRef.current = requestAnimationFrame(pull);
        } else {
          finishReset();
        }
      }, isPreview ? 2400 : 2800);
    },
    [myClientId, renderHockeyFrame],
  );

  // Trigger smooth 60fps spin / cinematic zoom-in puck run (synchronized with server winnerId + drawSeed when real)
  const runAnimation = useCallback(
    (
      isPreview: boolean,
      serverConfig?: {
        list: PvpParticipant[];
        winnerId: string;
        drawSeed: number;
        roundId: number;
        roundHash: string;
        spinStartAt: number;
      },
    ) => {
      stopLoops();
      const list = isPreview ? PREVIEW_ZONES : (serverConfig?.list ?? participantsRef.current);
      const bank = list.reduce((s, p) => s + p.amount, 0);
      if (list.length === 0 || bank <= 0) return;

      renderListRef.current = list;
      setPreviewActive(isPreview);

      const seedVal = serverConfig?.drawSeed ?? Math.random();
      let chosen = list[0];
      let chosenStartFrac = 0;
      let chosenSpanFrac = list[0].amount / bank;

      if (serverConfig?.winnerId) {
        let acc = 0;
        for (const p of list) {
          const span = p.amount / bank;
          if (p.id === serverConfig.winnerId) {
            chosen = p;
            chosenStartFrac = acc / bank;
            chosenSpanFrac = span;
            break;
          }
          acc += p.amount;
        }
      } else {
        const roll = seedVal * bank;
        let acc = 0;
        for (const p of list) {
          const span = p.amount / bank;
          if (roll <= acc + p.amount) {
            chosen = p;
            chosenStartFrac = acc / bank;
            chosenSpanFrac = span;
            break;
          }
          acc += p.amount;
        }
      }

      setPhase('spinning');
      winnerIdRef.current = null;
      soundFX.click(soundRef.current);

      const pseudoFrac = ((seedVal * 9301 + 49297) % 233280) / 233280;

      if (modeRef.current === 'roulette') {
        const offsetFrac = chosenStartFrac + chosenSpanFrac * (0.25 + pseudoFrac * 0.5);
        const targetMod = ((-offsetFrac * Math.PI * 2) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const currentAngle = angleRef.current;
        const currentMod = ((currentAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        let delta = targetMod - currentMod;
        if (delta < 0) delta += Math.PI * 2;
        const endAngle = currentAngle + Math.PI * 2 * 6 + delta;

        const duration = 4500;
        const elapsed = serverConfig
          ? clamp((Date.now() + serverOffsetRef.current) - serverConfig.spinStartAt, 0, duration - 120)
          : 0;
        const t0 = performance.now() - elapsed;

        const animate = (now: number) => {
          const t = Math.min(1, (now - t0) / duration);
          const ease = easeOutQuart(t);
          const ang = currentAngle + (endAngle - currentAngle) * ease;
          angleRef.current = ang;
          renderRouletteFrame(ang);
          if (t < 1) {
            rafRef.current = requestAnimationFrame(animate);
          } else {
            finalizeRound(chosen, isPreview, list, serverConfig?.roundId, serverConfig?.roundHash);
          }
        };
        rafRef.current = requestAnimationFrame(animate);
      } else {
        // HOCKEY: Fast bounces + dramatic cinematic camera zoom-in following the puck!
        const sorted = [...list].sort((a, b) => b.amount - a.amount);
        const rects = computeTreemap(
          sorted,
          RINK_PAD,
          RINK_PAD,
          RINK_W - RINK_PAD * 2,
          RINK_H - RINK_PAD * 2,
          5,
        );
        const targetRect = rects.find((r) => r.participant.id === chosen.id) ?? rects[0];
        const goalX = targetRect.x + targetRect.w / 2;
        const goalY = targetRect.y + targetRect.h / 2;

        const maxTileZoom = Math.min(
          2.65,
          Math.max(1.85, Math.min(RINK_W / Math.max(85, targetRect.w * 1.15), RINK_H / Math.max(75, targetRect.h * 1.15))),
        );

        const pk = puckRef.current;
        pk.vx = (pseudoFrac > 0.5 ? 1 : -1) * (7.2 + pseudoFrac * 2);
        pk.vy = (seedVal > 0.5 ? 1 : -1) * (5.6 + seedVal * 1.8);
        pk.trail = [];
        sparksRef.current = [];

        const duration = 5000;
        const elapsed = serverConfig
          ? clamp((Date.now() + serverOffsetRef.current) - serverConfig.spinStartAt, 0, duration - 120)
          : 0;
        const t0 = performance.now() - elapsed;
        let lastFrameAt = performance.now();
        let sparkFired = false;

        const animateHockey = (now: number) => {
          const dtScale = clamp((now - lastFrameAt) / 16.67, 0.35, 2.2);
          lastFrameAt = now;
          const t = Math.min(1, (now - t0) / duration);
          const cam = camRef.current;

          if (t < 0.44) {
            pk.x += pk.vx * dtScale;
            pk.y += pk.vy * dtScale;
            if (pk.x < 22 || pk.x > RINK_W - 22) {
              pk.vx *= -1;
              pk.x = clamp(pk.x, 22, RINK_W - 22);
              spawnSparks(pk.x, pk.y, 10);
              soundFX.tick(soundRef.current);
            }
            if (pk.y < 22 || pk.y > RINK_H - 22) {
              pk.vy *= -1;
              pk.y = clamp(pk.y, 22, RINK_H - 22);
              spawnSparks(pk.x, pk.y, 10);
              soundFX.tick(soundRef.current);
            }
            const zTarget = 1 + easeInOutCubic(t / 0.44) * 0.24;
            cam.zoom += (zTarget - cam.zoom) * 0.14;
            cam.x += (RINK_W / 2 + (pk.x - RINK_W / 2) * 0.24 - cam.x) * 0.1;
            cam.y += (RINK_H / 2 + (pk.y - RINK_H / 2) * 0.24 - cam.y) * 0.1;
          } else if (t < 0.84) {
            const sub = (t - 0.44) / 0.4;
            const speedMult = 1 - sub * 0.72;
            const pull = 0.045 + sub * 0.13;
            pk.x += (pk.vx * speedMult + (goalX - pk.x) * pull) * dtScale;
            pk.y += (pk.vy * speedMult + (goalY - pk.y) * pull) * dtScale;
            pk.x = clamp(pk.x, 22, RINK_W - 22);
            pk.y = clamp(pk.y, 22, RINK_H - 22);

            const targetZoom = 1.24 + easeInOutCubic(sub) * (maxTileZoom - 1.24);
            cam.zoom += (targetZoom - cam.zoom) * 0.12;

            const halfVisW = RINK_W / (2 * cam.zoom);
            const halfVisH = RINK_H / (2 * cam.zoom);
            const desiredX = clamp(pk.x, halfVisW, RINK_W - halfVisW);
            const desiredY = clamp(pk.y, halfVisH, RINK_H - halfVisH);
            cam.x += (desiredX - cam.x) * 0.14;
            cam.y += (desiredY - cam.y) * 0.14;
          } else {
            const sub = (t - 0.84) / 0.16;
            pk.x += (goalX - pk.x) * 0.26;
            pk.y += (goalY - pk.y) * 0.26;
            if (!sparkFired) {
              sparkFired = true;
              spawnSparks(goalX, goalY, 24);
              soundFX.cashout(soundRef.current);
            }
            const halfVisW = RINK_W / (2 * cam.zoom);
            const halfVisH = RINK_H / (2 * cam.zoom);
            const desiredX = clamp(goalX, halfVisW, RINK_W - halfVisW);
            const desiredY = clamp(goalY, halfVisH, RINK_H - halfVisH);
            cam.x += (desiredX - cam.x) * 0.18;
            cam.y += (desiredY - cam.y) * 0.18;
            cam.zoom += (maxTileZoom + 0.18 - cam.zoom) * 0.14;

            pk.trail.push({x: pk.x, y: pk.y});
            if (pk.trail.length > 10) pk.trail.shift();
            renderHockeyFrame(chosen.id, easeOutQuart(sub));
            if (t < 1) {
              rafRef.current = requestAnimationFrame(animateHockey);
            } else {
              finalizeRound(chosen, isPreview, list, serverConfig?.roundId, serverConfig?.roundHash);
            }
            return;
          }

          pk.trail.push({x: pk.x, y: pk.y});
          if (pk.trail.length > 12) pk.trail.shift();
          renderHockeyFrame(null, 0);
          rafRef.current = requestAnimationFrame(animateHockey);
        };
        rafRef.current = requestAnimationFrame(animateHockey);
      }
    },
    [finalizeRound, renderHockeyFrame, renderRouletteFrame, spawnSparks, stopLoops],
  );

  const applyServerRoom = useCallback(
    (room: ServerPvpRoom, serverNow?: number, serverHistory?: PvpHistoryEntry[]) => {
      if (typeof serverNow === 'number') {
        serverOffsetRef.current = serverNow - Date.now();
      }
      if (Array.isArray(serverHistory)) {
        setHistory(serverHistory);
      }
      const mapped = mapServerParticipants(room);
      setRoundId(room.roundId);
      setServerHash(room.roundHash || '');
      setParticipants(mapped);
      setRoomOnline(true);

      // Ignore room phase updates while local animation preview is running
      if (previewActiveRef.current) return;

      const animKey = `${room.mode}:${room.subMode}:${room.roundId}:${room.spinStartAt}`;

      if (room.phase === 'spinning' && room.winnerId) {
        if (lastAnimatedKeyRef.current !== animKey) {
          lastAnimatedKeyRef.current = animKey;
          runAnimation(false, {
            list: mapped,
            winnerId: room.winnerId,
            drawSeed: room.drawSeed,
            roundId: room.roundId,
            roundHash: room.roundHash,
            spinStartAt: room.spinStartAt,
          });
        }
      } else if (room.phase === 'winner' && room.winnerId) {
        const winP = mapped.find((p) => p.id === room.winnerId) || null;
        if (phaseRef.current !== 'spinning' && winP) {
          winnerIdRef.current = winP.id;
          setWinner(winP);
          setPointerPlayer(winP);
          setPhase('winner');
          const creditKey = `${room.mode}:${room.subMode}:${room.roundId}`;
          if (!creditedRoundKeysRef.current.has(creditKey)) {
            creditedRoundKeysRef.current.add(creditKey);
            if (winP.isUser || winP.clientId === myClientId) {
              const bank = mapped.reduce((s, p) => s + p.amount, 0);
              creditWinRef.current(
                round2(bank),
                `Победа PVP ${room.mode === 'roulette' ? 'Рулетка' : 'Хоккей'}`,
                `Банк ${formatStars(bank)} Stars`,
              );
              soundFX.win(soundRef.current);
              showToastRef.current(`Победа! Забрали банк ${formatStars(round2(bank))} Stars`, 'emerald');
            }
          }
        }
      } else if (room.phase === 'waiting') {
        if (phaseRef.current !== 'spinning' && !previewActiveRef.current) {
          if (phaseRef.current === 'winner') {
            winnerIdRef.current = null;
            lastSliceIdRef.current = null;
            setWinner(null);
            setPointerPlayer(null);
            camRef.current = {x: RINK_W / 2, y: RINK_H / 2, zoom: 1};
          }
          setPhase('waiting');
        }
      }
    },
    [mapServerParticipants, myClientId, runAnimation],
  );

  const applyServerRoomRef = useRef(applyServerRoom);
  applyServerRoomRef.current = applyServerRoom;

  // Real-time shared room polling so PC & Phone stay synced WITHOUT resetting active animations
  useEffect(() => {
    let cancelled = false;
    stopLoops();
    setPreviewActive(false);
    setWinner(null);
    setPointerPlayer(null);
    setPhase('waiting');
    winnerIdRef.current = null;
    lastSliceIdRef.current = null;
    lastAnimatedKeyRef.current = '';
    camRef.current = {x: RINK_W / 2, y: RINK_H / 2, zoom: 1};

    const poll = async () => {
      if (cancelled || pollInFlightRef.current) return;
      pollInFlightRef.current = true;
      try {
        const resp = await fetch(
          `/api/pvp/state?mode=${encodeURIComponent(mode)}&subMode=${encodeURIComponent(hockeySub)}`,
          {cache: 'no-store'},
        );
        if (!resp.ok) {
          if (!cancelled) setRoomOnline(false);
          return;
        }
        const data = (await resp.json()) as {
          ok?: boolean;
          serverNow?: number;
          room?: ServerPvpRoom;
          history?: PvpHistoryEntry[];
        };
        if (!cancelled && data.ok && data.room) {
          applyServerRoomRef.current(data.room, data.serverNow, data.history);
        }
      } catch {
        if (!cancelled) setRoomOnline(false);
      } finally {
        pollInFlightRef.current = false;
      }
    };

    void poll();
    const iv = window.setInterval(() => void poll(), 950);
    return () => {
      cancelled = true;
      window.clearInterval(iv);
    };
  }, [mode, hockeySub, stopLoops]);

  const parsedBet = useMemo(() => {
    const num = Number(betInput);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return Math.round(num);
  }, [betInput]);

  const handleAdjust = (delta: number) => {
    const base = parsedBet || 10;
    const next = Math.max(10, Math.min(Math.max(10, Math.floor(balance)), base + delta));
    setBetInput(String(next));
    soundFX.click(soundEnabled);
  };

  const handleMax = () => {
    setBetInput(String(Math.max(10, Math.floor(balance))));
    soundFX.click(soundEnabled);
  };

  const handlePlaceBet = async () => {
    if (betBusy) return;
    if (phase !== 'waiting' || previewActive) {
      showToast('Раунд уже идёт — дождитесь завершения', 'gold');
      return;
    }
    if (parsedBet < 10) {
      showToast('Минимальная ставка — 10 Stars', 'red');
      return;
    }
    if (parsedBet > balance) {
      showToast('Недостаточно Stars на балансе', 'red');
      return;
    }

    setBetBusy(true);
    try {
      const displayName = (userName || '').trim() || 'Игрок';
      const resp = await fetch('/api/pvp/bet', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          mode,
          subMode: hockeySub,
          clientId: myClientId,
          name: displayName,
          handle: userHandle || '@player',
          amount: parsedBet,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        serverNow?: number;
        room?: ServerPvpRoom;
        error?: string;
      };
      if (!resp.ok || !data.ok || !data.room) {
        showToast(data.error || 'Не удалось принять ставку — повторите', 'red');
        return;
      }
      const ok = spendStars(
        parsedBet,
        mode === 'roulette' ? 'Ставка PVP Рулетка' : 'Ставка PVP Хоккей',
        `Раунд № ${data.room.roundId}`,
      );
      if (!ok) return;
      soundFX.cashout(soundEnabled);
      applyServerRoom(data.room, data.serverNow);
      showToast(`+${formatStars(parsedBet)} Stars внесено в общий банк`, 'emerald');
    } catch {
      showToast('Нет связи с игровой комнатой', 'red');
    } finally {
      setBetBusy(false);
    }
  };

  const handleLaunchAction = async () => {
    if (startBusy) return;
    if (participants.length === 0) {
      // Strictly local visual animation preview (zero bots, zero credits)
      runAnimation(true);
      return;
    }
    setStartBusy(true);
    try {
      const resp = await fetch('/api/pvp/start', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({mode, subMode: hockeySub}),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        serverNow?: number;
        room?: ServerPvpRoom;
        error?: string;
      };
      if (!resp.ok || !data.ok || !data.room) {
        showToast(data.error || 'Не удалось запустить раунд', 'red');
        return;
      }
      applyServerRoom(data.room, data.serverNow);
    } catch {
      showToast('Ошибка связи с сервером', 'red');
    } finally {
      setStartBusy(false);
    }
  };

  const handleCopyHash = () => {
    navigator.clipboard?.writeText(roundHash).catch(() => {});
    setCopiedHash(true);
    soundFX.click(soundEnabled);
    window.setTimeout(() => setCopiedHash(false), 1600);
  };

  const glowColor =
    phase === 'winner' && winner
      ? winner.color
      : pointerPlayer?.color ?? SLICE_PALETTE[0];

  const usdEstimate = (parsedBet * 0.015).toFixed(2);

  return (
    <div className="space-y-4 max-w-xl mx-auto">
      {/* Mode Header Strip: Fair Shield + Рулетка | Хоккей + History */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowFair(true)}
          aria-label="Честная игра"
          className="w-10 h-10 rounded-xl bg-[#101618] border border-white/[0.08] flex items-center justify-center text-slate-300 hover:text-emerald-400 cursor-pointer transition-colors shrink-0"
        >
          <ShieldCheck className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#101618] border border-white/[0.08]">
          <button
            type="button"
            disabled={phase !== 'waiting'}
            onClick={() => {
              setMode('roulette');
              soundFX.click(soundEnabled);
            }}
            className={`px-4 py-1.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap ${
              mode === 'roulette'
                ? 'bg-emerald-500/20 text-[#19f0a4]'
                : 'text-[#8b9a9e] hover:text-white'
            }`}
          >
            Рулетка
          </button>
          <button
            type="button"
            disabled={phase !== 'waiting'}
            onClick={() => {
              setMode('hockey');
              soundFX.click(soundEnabled);
            }}
            className={`px-4 py-1.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap ${
              mode === 'hockey'
                ? 'bg-sky-500/20 text-sky-300'
                : 'text-[#8b9a9e] hover:text-white'
            }`}
          >
            Хоккей
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowHistory(true)}
          aria-label="История игр PVP"
          className="w-10 h-10 rounded-xl bg-[#101618] border border-white/[0.08] flex items-center justify-center text-slate-300 hover:text-white cursor-pointer transition-colors shrink-0"
        >
          <Clock className="w-4 h-4" />
        </button>
      </div>

      {/* Sub-mode selector for Hockey */}
      {mode === 'hockey' && (
        <div className="flex items-center justify-center gap-1 p-1 rounded-2xl bg-[#101618] border border-white/[0.07] max-w-[240px] mx-auto">
          <button
            type="button"
            disabled={phase !== 'waiting'}
            onClick={() => {
              setHockeySub('free');
              soundFX.click(soundEnabled);
            }}
            className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              hockeySub === 'free' ? 'bg-white/[0.12] text-white' : 'text-[#8b9a9e]'
            }`}
          >
            Общий
          </button>
          <button
            type="button"
            disabled={phase !== 'waiting'}
            onClick={() => {
              setHockeySub('team');
              soundFX.click(soundEnabled);
            }}
            className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              hockeySub === 'team' ? 'bg-white/[0.12] text-white' : 'text-[#8b9a9e]'
            }`}
          >
            Командный
          </button>
        </div>
      )}

      {/* Main Arena Surface */}
      <div className="relative rounded-3xl bg-[#0c1113] border border-white/[0.07] p-4 sm:p-5 overflow-hidden">
        {mode === 'roulette' ? (
          <div className="relative flex flex-col items-center justify-center pt-5 pb-3">
            <div
              className="pointer-events-none absolute -inset-x-8 bottom-0 h-44 transition-colors duration-300 opacity-50 blur-3xl"
              style={{
                background: `radial-gradient(ellipse 60% 70% at 50% 85%, ${glowColor}, transparent 72%)`,
              }}
            />

            <div className="relative z-20 flex flex-col items-center -mb-5">
              <AnimatePresence mode="wait">
                {pointerPlayer && (
                  <motion.div
                    key={pointerPlayer.id}
                    initial={{opacity: 0, y: -4, scale: 0.94}}
                    animate={{opacity: 1, y: 0, scale: 1}}
                    exit={{opacity: 0, scale: 0.94}}
                    transition={{duration: 0.14}}
                    className="mb-1 flex items-center gap-1.5 rounded-full bg-[#101618]/95 border border-white/[0.16] px-2.5 py-1 shadow-lg max-w-[160px]"
                  >
                    <span
                      className="w-4 h-4 rounded-full text-[9px] font-black text-black flex items-center justify-center shrink-0"
                      style={{backgroundColor: pointerPlayer.color}}
                    >
                      {pointerPlayer.initials[0]}
                    </span>
                    <span className="text-[11px] font-extrabold text-white truncate">
                      {pointerPlayer.name}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="w-7 h-7 rounded-full rounded-br-none rotate-45 bg-gradient-to-br from-white via-slate-100 to-slate-300 shadow-[0_6px_16px_rgba(0,0,0,0.55)] border border-white flex items-center justify-center">
                <div className="w-2.5 h-2.5 rounded-full bg-[#0e1315]/85" />
              </div>
            </div>

            <div className="relative z-10 w-[256px] h-[256px] flex items-center justify-center">
              <canvas ref={rouletteCanvasRef} className="w-[256px] h-[256px] block" />
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <div className="flex items-center gap-1.5">
                  <StarGlyph className="w-5 h-5" />
                  <span className="text-2xl font-black text-white tabular-nums">
                    {formatStars(previewActive ? 100 : totalBank)}
                  </span>
                </div>
                {phase === 'winner' && winner && (
                  <span className="text-[10px] font-extrabold text-emerald-300 mt-0.5 uppercase tracking-wide">
                    {winner.name}
                  </span>
                )}
              </div>
            </div>

            <div
              className="pointer-events-none mt-[-10px] w-56 h-4 rounded-full blur-sm opacity-65 transition-colors duration-300"
              style={{backgroundColor: glowColor}}
            />
          </div>
        ) : (
          <div className="relative flex justify-center">
            <canvas
              ref={hockeyCanvasRef}
              onClick={() => {
                if (phase === 'waiting' && participants.length === 0) runAnimation(true);
              }}
              className="w-full max-w-[360px] h-auto aspect-[360/248] rounded-2xl block cursor-pointer"
            />
            {phase === 'waiting' && participants.length === 0 && (
              <button
                type="button"
                onClick={() => runAnimation(true)}
                className="absolute bottom-3 left-1/2 -translate-x-1/2 h-8 px-3.5 rounded-full bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[11px] font-extrabold text-sky-200 inline-flex items-center gap-1.5 backdrop-blur-md cursor-pointer transition-colors"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>Запустить демо шайбы</span>
              </button>
            )}
          </div>
        )}

        {/* Timer + Bank Footer Row */}
        <div className="relative z-10 mt-3 pt-3 border-t border-white/[0.08] flex items-center justify-between">
          <div>
            <p className="text-[11px] font-medium text-[#8b9a9e]">До старта</p>
            <p
              className={`text-sm font-extrabold flex items-center gap-1.5 mt-0.5 ${
                phase === 'spinning'
                  ? 'text-sky-400'
                  : phase === 'winner'
                    ? 'text-emerald-400'
                    : 'text-[#19f0a4]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>
                {phase === 'spinning'
                  ? previewActive
                    ? 'Просмотр'
                    : 'В игре'
                  : phase === 'winner'
                    ? 'Готово'
                    : 'Ожидание'}
              </span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-medium text-[#8b9a9e]">Банк</p>
            <p className="text-sm font-extrabold text-white tabular-nums flex items-center justify-end gap-1 mt-0.5">
              <StarGlyph className="w-3.5 h-3.5" />
              <span>{formatStars(totalBank)}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Betting Panel */}
      <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 sm:p-5 space-y-3.5">
        <p className="text-center text-xs font-semibold text-[#8b9a9e]">Введите сумму ставки</p>

        <div className="flex flex-col items-center">
          <div className="flex items-center justify-center gap-2">
            <StarGlyph className="w-6 h-6" />
            <input
              type="number"
              inputMode="numeric"
              min={10}
              value={betInput}
              disabled={phase !== 'waiting'}
              onChange={(e) => setBetInput(e.target.value.replace(/[^\d]/g, ''))}
              aria-label="Сумма ставки PVP"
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
            disabled={phase !== 'waiting'}
            onClick={() => handleAdjust(-10)}
            className="h-11 rounded-2xl bg-[#161e21] hover:bg-[#1d272b] border border-white/[0.07] text-sm font-extrabold text-slate-200 tabular-nums cursor-pointer disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            -10
          </button>
          <button
            type="button"
            disabled={phase !== 'waiting'}
            onClick={() => handleAdjust(50)}
            className="h-11 rounded-2xl bg-[#161e21] hover:bg-[#1d272b] border border-white/[0.07] text-sm font-extrabold text-slate-200 tabular-nums cursor-pointer disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            +50
          </button>
          <button
            type="button"
            disabled={phase !== 'waiting'}
            onClick={handleMax}
            className="h-11 rounded-2xl bg-[#161e21] hover:bg-[#1d272b] border border-white/[0.07] text-sm font-extrabold text-slate-200 cursor-pointer disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            MAX
          </button>
        </div>

        <button
          type="button"
          disabled={phase !== 'waiting' || betBusy}
          onClick={() => void handlePlaceBet()}
          className={`w-full h-12 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-1.5 cursor-pointer transition-all disabled:cursor-not-allowed whitespace-nowrap ${
            phase === 'spinning'
              ? 'bg-white/[0.06] text-[#8b9a9e]'
              : phase === 'winner'
                ? 'bg-emerald-500/18 border border-emerald-500/35 text-emerald-300'
                : 'emerald-cta hover:brightness-105'
          }`}
        >
          {phase === 'spinning' ? (
            <>
              <Lock className="w-4 h-4" />
              <span>{previewActive ? 'Идёт просмотр...' : 'Идёт игра'}</span>
            </>
          ) : phase === 'winner' ? (
            <span>Победитель определён</span>
          ) : (
            <span>
              {betBusy ? 'Отправка...' : `${userJoinedRound ? 'Добавить' : 'Поставить'} ${formatStars(parsedBet || 10)} ★`}
            </span>
          )}
        </button>

        {/* Honest Launch / Animation Preview button (zero bots, zero fake balances) */}
        {phase === 'waiting' && (
          <button
            type="button"
            disabled={startBusy}
            onClick={() => void handleLaunchAction()}
            className="w-full h-11 rounded-2xl bg-[#161e21] hover:bg-[#1d272b] border border-white/[0.07] text-xs font-bold text-slate-200 flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            <span>
              {startBusy
                ? 'Запуск...'
                : participants.length > 0
                  ? 'Запустить раунд'
                  : 'Просмотр анимации'}
            </span>
          </button>
        )}
        {!roomOnline && (
          <p className="text-[11px] text-amber-300/90 text-center">
            Восстанавливаем связь с общей комнатой…
          </p>
        )}
      </div>

      {/* Participants List — strictly real entries, zero fake bots */}
      <div className="rounded-3xl bg-[#101618] border border-white/[0.07] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm sm:text-base font-extrabold text-white">Список участников</h3>
          <span
            className={`text-xs font-bold flex items-center gap-1 ${
              phase === 'spinning' ? 'text-sky-400' : 'text-[#19f0a4]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{phase === 'spinning' ? 'В игре' : 'Ожидание'}</span>
          </span>
        </div>

        {sortedParticipants.length === 0 ? (
          <div className="rounded-2xl bg-[#141b1e] py-7 text-center text-sm text-[#8b9a9e]">
            Ставок пока нет. Сделайте первую
          </div>
        ) : (
          <div className="space-y-2">
            {sortedParticipants.map((p, idx) => {
              const chance = totalBank > 0 ? round2((p.amount / totalBank) * 100) : 0;
              const col = displayColor(p, idx);
              const isWinRow = phase === 'winner' && winner?.id === p.id;
              return (
                <div
                  key={p.id}
                  className={`flex items-center gap-2.5 rounded-2xl px-3 py-2.5 border transition-colors ${
                    isWinRow
                      ? 'bg-emerald-500/15 border-emerald-400/45'
                      : 'bg-[#161e21] border-white/[0.05]'
                  }`}
                >
                  <span className="text-xs font-bold text-[#8b9a9e] w-5 tabular-nums">
                    #{idx + 1}
                  </span>
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-black text-white shrink-0 border border-white/20"
                    style={{backgroundColor: col}}
                  >
                    {p.initials}
                  </div>
                  <p className="text-sm font-bold text-white truncate flex-1 min-w-0">
                    {p.name}
                  </p>
                  <span
                    className="text-xs font-extrabold tabular-nums shrink-0"
                    style={{color: mode === 'hockey' ? '#e2e8f0' : col}}
                  >
                    {chance}%
                  </span>
                  <span className="text-xs font-extrabold text-amber-300 tabular-nums flex items-center gap-0.5 shrink-0">
                    <StarGlyph className="w-3 h-3" />
                    {formatStars(p.amount)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Provably Fair Modal */}
      {showFair && (
        <ModalShell title="Честная игра" onClose={() => setShowFair(false)}>
          <div className="space-y-4">
            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-white">
                  {phase === 'waiting' ? 'Идёт приём ставок' : 'Ставки заморожены'}
                </p>
                <p className="text-xs text-[#8b9a9e]">
                  Хеш уже записан — итог не подменить
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
              <div className="rounded-xl bg-[#161e21] p-2.5 border border-emerald-500/25">
                <p className="font-bold text-emerald-400">1. Хеш</p>
                <p className="text-[#8b9a9e] mt-0.5">записан</p>
              </div>
              <div
                className={`rounded-xl bg-[#161e21] p-2.5 border ${
                  phase !== 'waiting' ? 'border-emerald-500/25' : 'border-white/[0.06]'
                }`}
              >
                <p className={`font-bold ${phase !== 'waiting' ? 'text-emerald-400' : 'text-white'}`}>
                  2. Ставки
                </p>
                <p className="text-[#8b9a9e] mt-0.5">
                  {phase !== 'waiting' ? 'приняты' : 'идёт приём'}
                </p>
              </div>
              <div
                className={`rounded-xl bg-[#161e21] p-2.5 border ${
                  phase === 'winner' ? 'border-emerald-500/25' : 'border-white/[0.06]'
                }`}
              >
                <p className={`font-bold ${phase === 'winner' ? 'text-emerald-400' : 'text-slate-300'}`}>
                  3. Итог
                </p>
                <p className="text-[#8b9a9e] mt-0.5">по весу</p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#161e21] border border-white/[0.07] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#8b9a9e]">Хеш раунда № {roundId}</span>
                <button
                  type="button"
                  onClick={handleCopyHash}
                  className="flex items-center gap-1 text-xs font-bold text-emerald-400 cursor-pointer"
                >
                  {copiedHash ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedHash ? 'Скопировано' : 'Копия'}</span>
                </button>
              </div>
              <p className="font-mono-num text-[11px] leading-relaxed text-slate-300 break-all">
                {roundHash}
              </p>
            </div>
          </div>
        </ModalShell>
      )}

      {/* History Modal */}
      {showHistory && (
        <ModalShell title="История игр · PVP" onClose={() => setShowHistory(false)}>
          {history.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#8b9a9e]">
              Завершённых раундов пока нет
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl bg-[#161e21] border border-white/[0.07] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-[#8b9a9e]">
                    <span>
                      {item.mode === 'roulette' ? 'Рулетка' : 'Хоккей'} · {item.timestamp}
                    </span>
                    <span className="font-mono-num text-slate-300">№ {item.id}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{backgroundColor: item.winnerColor}}
                      />
                      <span className="text-sm font-extrabold text-white truncate">
                        {item.winnerName}
                      </span>
                      <span className="text-xs font-bold text-[#8b9a9e] tabular-nums">
                        {item.chance}%
                      </span>
                    </div>
                    <span className="text-sm font-extrabold text-emerald-400 tabular-nums shrink-0">
                      {formatStars(item.bank)} Stars
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ModalShell>
      )}
    </div>
  );
}
