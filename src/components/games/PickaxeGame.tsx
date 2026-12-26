import {AnimatePresence, motion} from 'framer-motion';
import {Play, Sparkles} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {formatStars, round2} from '../../store/useGameStore';
import type {GiftIconKey} from '../../types/app';
import {soundFX} from '../../utils/sound';
import {GiftIcon, StarGlyph} from '../GiftIcon';

interface PickaxeGameProps {
  balance: number;
  soundEnabled: boolean;
  spendStars: (amount: number, title: string, subtitle: string) => boolean;
  creditWin: (amount: number, title: string, subtitle: string) => void;
  showToast: (text: string, tone?: 'emerald' | 'gold' | 'red') => void;
}

type ToolKind = 'wood' | 'iron' | 'gold' | 'diamond' | 'enchanted';
type BlockKind =
  | 'grass'
  | 'dirt'
  | 'stone'
  | 'goldOre'
  | 'redstoneOre'
  | 'emeraldOre'
  | 'diamondOre'
  | 'obsidian'
  | 'goldBlock'
  | 'diamondBlock';

interface OreBlock {
  id: string;
  kind: BlockKind;
  hp: number;
  maxHp: number;
  hitFlash: number;
}

interface TrayTool {
  id: string;
  kind: ToolKind;
  col: number; // 0..4
  used: boolean;
  active: boolean;
}

interface ColumnPrize {
  col: number;
  giftIcon: GiftIconKey;
  name: string;
  mult: number;
  stars: number;
  claimed: boolean;
}

const COLS = 5;
const ROWS = 6;

const BLOCK_MAX_HP: Record<BlockKind, number> = {
  grass: 1,
  dirt: 1,
  stone: 2,
  goldOre: 2,
  redstoneOre: 2,
  emeraldOre: 3,
  diamondOre: 3,
  obsidian: 5,
  goldBlock: 4,
  diamondBlock: 4,
};

const TOOL_POWER: Record<ToolKind, number> = {
  wood: 1,
  iron: 2,
  gold: 3,
  diamond: 5,
  enchanted: 6,
};

const TOOL_LABEL: Record<ToolKind, string> = {
  wood: 'Дерево',
  iron: 'Железо',
  gold: 'Золото',
  diamond: 'Алмаз',
  enchanted: 'Чар-книга',
};

const GIFT_POOL: {icon: GiftIconKey; name: string}[] = [
  {icon: 'coffee', name: 'Hot Coffee'},
  {icon: 'snowGlobe', name: 'Snow Globe'},
  {icon: 'crystalFlower', name: 'Crystal Flower'},
  {icon: 'cap', name: 'Durov Cap'},
  {icon: 'watch', name: 'Gold Watch'},
  {icon: 'frog', name: 'Plush Pepe'},
];

function PixelPickaxeSvg({kind, className = 'w-10 h-10'}: {kind: ToolKind; className?: string}) {
  if (kind === 'enchanted') {
    return (
      <svg viewBox="0 0 24 24" className={className} shapeRendering="crispEdges" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="2" fill="#9f1239" />
        <rect x="6" y="5" width="13" height="14" fill="#be123c" />
        <rect x="6" y="16" width="13" height="3" fill="#fef3c7" />
        <rect x="4" y="6" width="3" height="12" fill="#facc15" />
        <rect x="9" y="7" width="8" height="2" fill="#fde047" />
        <rect x="10" y="11" width="6" height="2" fill="#67e8f9" />
        <rect x="8" y="4" width="2" height="2" fill="#f5d0fe" />
        <rect x="17" y="10" width="2" height="2" fill="#f5d0fe" />
      </svg>
    );
  }

  const palette =
    kind === 'diamond'
      ? {edge: '#0284c7', main: '#22d3ee', hi: '#cffafe'}
      : kind === 'gold'
      ? {edge: '#b45309', main: '#facc15', hi: '#fef9c3'}
      : kind === 'iron'
      ? {edge: '#475569', main: '#cbd5e1', hi: '#f8fafc'}
      : {edge: '#5c3416', main: '#a16207', hi: '#d97706'};

  return (
    <svg viewBox="0 0 24 24" className={className} shapeRendering="crispEdges" aria-hidden="true">
      {/* Handle */}
      <rect x="3" y="18" width="3" height="3" fill="#451a03" />
      <rect x="5" y="16" width="3" height="3" fill="#78350f" />
      <rect x="7" y="14" width="3" height="3" fill="#92400e" />
      <rect x="9" y="12" width="3" height="3" fill="#78350f" />
      <rect x="11" y="10" width="3" height="3" fill="#92400e" />
      <rect x="13" y="8" width="3" height="3" fill="#78350f" />
      <rect x="15" y="6" width="3" height="3" fill="#451a03" />
      {/* Blade */}
      <rect x="6" y="3" width="11" height="2.5" fill={palette.edge} />
      <rect x="8" y="3" width="8" height="2.2" fill={palette.main} />
      <rect x="10" y="3.2" width="4" height="1.4" fill={palette.hi} />
      <rect x="4" y="4.8" width="4" height="2.5" fill={palette.main} />
      <rect x="16" y="5" width="4" height="3" fill={palette.edge} />
      <rect x="17" y="7" width="3" height="5" fill={palette.main} />
      <rect x="18" y="11" width="2.5" height="5" fill={palette.edge} />
      <rect x="15" y="6" width="3" height="3" fill={palette.hi} />
    </svg>
  );
}

function PixelOreBlock({block}: {block: OreBlock | null}) {
  if (!block) {
    return (
      <div className="aspect-square rounded-[4px] bg-slate-950/18 border border-white/[0.06]" />
    );
  }

  const dmgRatio = 1 - block.hp / block.maxHp;

  const renderTexture = () => {
    switch (block.kind) {
      case 'grass':
        return (
          <div className="w-full h-full flex flex-col">
            <div className="h-[34%] bg-gradient-to-b from-[#a3e635] via-[#65a30d] to-[#4d7c0f] relative">
              <div className="absolute bottom-0 left-1 w-2 h-1.5 bg-[#65a30d]" />
              <div className="absolute bottom-0 right-2 w-2.5 h-1 bg-[#4d7c0f]" />
            </div>
            <div className="flex-1 bg-gradient-to-b from-[#b45309] to-[#7c2d12] relative">
              <span className="absolute top-1 left-1.5 w-1.5 h-1.5 bg-[#d97706]/60" />
              <span className="absolute bottom-1 right-2 w-2 h-1.5 bg-[#451a03]/45" />
            </div>
          </div>
        );
      case 'dirt':
        return (
          <div className="w-full h-full bg-gradient-to-br from-[#c26318] via-[#a14d12] to-[#7c350a] relative">
            <span className="absolute top-1.5 left-2 w-2 h-1.5 bg-[#d97706]/45" />
            <span className="absolute bottom-2 right-1.5 w-2.5 h-2 bg-[#451a03]/35" />
            <span className="absolute bottom-1 left-3 w-1.5 h-1.5 bg-[#ea580c]/30" />
          </div>
        );
      case 'stone':
        return (
          <div className="w-full h-full bg-gradient-to-br from-[#94a3b8] via-[#7c8a98] to-[#5e6b78] relative">
            <span className="absolute top-1.5 left-1.5 w-3 h-1 bg-white/25" />
            <span className="absolute bottom-2 right-1 w-3.5 h-1.5 bg-slate-900/25" />
            <span className="absolute top-1/2 left-1/2 -translate-x-1/2 w-4 h-1 bg-slate-800/20" />
          </div>
        );
      case 'goldOre':
        return (
          <div className="w-full h-full bg-[#7c8a98] relative">
            <span className="absolute top-1.5 left-2 w-2 h-2 bg-[#facc15] shadow-[inset_0_-1px_0_#a16207]" />
            <span className="absolute top-3 right-2 w-2 h-1.5 bg-[#fde047]" />
            <span className="absolute bottom-2 left-3 w-2.5 h-2 bg-[#eab308]" />
            <span className="absolute bottom-1.5 right-3 w-1.5 h-1.5 bg-[#ca8a04]" />
          </div>
        );
      case 'redstoneOre':
        return (
          <div className="w-full h-full bg-[#7c8a98] relative">
            <span className="absolute top-1.5 left-2 w-2 h-2 bg-[#ef4444]" />
            <span className="absolute top-3 right-1.5 w-2 h-2 bg-[#dc2626]" />
            <span className="absolute bottom-2 left-2.5 w-2 h-1.5 bg-[#f87171]" />
            <span className="absolute bottom-1.5 right-3 w-2 h-1.5 bg-[#b91c1c]" />
          </div>
        );
      case 'emeraldOre':
        return (
          <div className="w-full h-full bg-[#7c8a98] relative">
            <span className="absolute top-1.5 left-2.5 w-2 h-2 bg-[#22c55e]" />
            <span className="absolute top-4 right-2 w-2 h-2 bg-[#4ade80]" />
            <span className="absolute bottom-2 left-2 w-2.5 h-2 bg-[#16a34a]" />
          </div>
        );
      case 'diamondOre':
        return (
          <div className="w-full h-full bg-[#7c8a98] relative">
            <span className="absolute top-1.5 left-2 w-2 h-2 bg-[#22d3ee]" />
            <span className="absolute top-3 right-2 w-2.5 h-2 bg-[#67e8f9]" />
            <span className="absolute bottom-2 left-3 w-2 h-2 bg-[#06b6d4]" />
            <span className="absolute bottom-1.5 right-3 w-1.5 h-1.5 bg-[#a5f3fc]" />
          </div>
        );
      case 'obsidian':
        return (
          <div className="w-full h-full bg-gradient-to-br from-[#2e1a47] via-[#1c102e] to-[#0f081a] relative">
            <span className="absolute top-1.5 left-1.5 w-2.5 h-2 bg-[#581c87]/55" />
            <span className="absolute bottom-2 right-1.5 w-2 h-2 bg-[#7e22ce]/45" />
          </div>
        );
      case 'goldBlock':
        return (
          <div className="w-full h-full bg-gradient-to-br from-[#fef08a] via-[#facc15] to-[#ca8a04] relative border border-[#fde047]/70">
            <span className="absolute inset-1 border border-[#a16207]/35" />
          </div>
        );
      case 'diamondBlock':
        return (
          <div className="w-full h-full bg-gradient-to-br from-[#cffafe] via-[#22d3ee] to-[#0891b2] relative border border-[#a5f3fc]/80">
            <span className="absolute inset-1 border border-white/40" />
          </div>
        );
    }
  };

  return (
    <motion.div
      layout
      animate={block.hitFlash > 0 ? {scale: [1, 0.88, 1], filter: ['brightness(1.6)', 'brightness(1)']} : {scale: 1}}
      transition={{duration: 0.16}}
      className="aspect-square rounded-[4px] overflow-hidden relative border border-black/35 shadow-[inset_0_2px_0_rgba(255,255,255,0.28),inset_0_-2px_0_rgba(0,0,0,0.3)]"
    >
      {renderTexture()}
      {dmgRatio > 0 && (
        <svg viewBox="0 0 24 24" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
          <path d="M5 3 L10 10 L8 15" stroke="rgba(15,23,42,0.75)" strokeWidth="1.8" fill="none" />
          {dmgRatio > 0.45 && (
            <path d="M18 4 L13 11 L16 19 M10 10 L14 11" stroke="rgba(15,23,42,0.85)" strokeWidth="2" fill="none" />
          )}
        </svg>
      )}
    </motion.div>
  );
}

function buildShaft(): (OreBlock | null)[][] {
  const pickRandom = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const midOres: BlockKind[] = ['stone', 'goldOre', 'diamondOre', 'redstoneOre', 'emeraldOre'];
  const deepOres: BlockKind[] = ['redstoneOre', 'diamondOre', 'goldOre', 'obsidian', 'goldBlock'];
  const floorBlocks: BlockKind[] = ['obsidian', 'diamondBlock', 'goldBlock'];

  return Array.from({length: ROWS}, (_, r) =>
    Array.from({length: COLS}, (_, c) => {
      let kind: BlockKind;
      if (r === 0) kind = 'grass';
      else if (r === 1) kind = c % 2 === 0 ? 'stone' : 'dirt';
      else if (r === 2) kind = pickRandom(['stone', 'goldOre', 'diamondOre', 'redstoneOre']);
      else if (r === 3) kind = pickRandom(midOres);
      else if (r === 4) kind = pickRandom(deepOres);
      else kind = pickRandom(floorBlocks);

      const maxHp = BLOCK_MAX_HP[kind];
      return {id: `${r}-${c}-${Math.random().toString(36).slice(2, 6)}`, kind, hp: maxHp, maxHp, hitFlash: 0};
    }),
  );
}

function buildPrizes(bet: number): ColumnPrize[] {
  const multPool = [1.65, 2.2, 3.1, 1.7, 8.8].sort(() => Math.random() - 0.5);
  const shuffledGifts = [...GIFT_POOL].sort(() => Math.random() - 0.5);
  return Array.from({length: COLS}, (_, col) => {
    const mult = multPool[col];
    const g = shuffledGifts[col % shuffledGifts.length];
    return {
      col,
      giftIcon: g.icon,
      name: g.name,
      mult,
      stars: Math.max(10, Math.round(bet * mult)),
      claimed: false,
    };
  });
}

function buildTray(): TrayTool[] {
  const tools: TrayTool[] = [];
  const total = 14;
  for (let i = 0; i < total; i++) {
    const roll = Math.random();
    let kind: ToolKind = 'wood';
    if (roll > 0.91) kind = 'enchanted';
    else if (roll > 0.72) kind = 'diamond';
    else if (roll > 0.5) kind = 'gold';
    else if (roll > 0.28) kind = 'iron';
    tools.push({
      id: `t-${i}-${Math.random().toString(36).slice(2, 5)}`,
      kind,
      col: i % COLS,
      used: false,
      active: false,
    });
  }
  return tools;
}

export function PickaxeGame({
  balance,
  soundEnabled,
  spendStars,
  creditWin,
  showToast,
}: PickaxeGameProps) {
  const [bet, setBet] = useState(250);
  const [grid, setGrid] = useState<(OreBlock | null)[][]>(() => buildShaft());
  const [prizes, setPrizes] = useState<ColumnPrize[]>(() => buildPrizes(250));
  const [tray, setTray] = useState<TrayTool[]>(() => buildTray());
  const [running, setRunning] = useState(false);
  const [roundWin, setRoundWin] = useState<number | null>(null);
  const [blastPos, setBlastPos] = useState<{r: number; c: number; id: number} | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const changeBet = (next: number) => {
    if (running) return;
    const clamped = Math.max(10, Math.min(25000, Math.floor(next)));
    setBet(clamped);
    setPrizes(buildPrizes(clamped));
  };

  const startRound = () => {
    if (running) return;
    if (bet > balance) {
      showToast('Недостаточно Stars', 'red');
      return;
    }
    const ok = spendStars(bet, 'Игровая ставка Кирка', 'Шахта 5×6 · 14 инструментов');
    if (!ok) return;

    const freshGrid = buildShaft();
    const freshPrizes = buildPrizes(bet);
    const freshTray = buildTray();

    setGrid(freshGrid);
    setPrizes(freshPrizes);
    setTray(freshTray);
    setRoundWin(null);
    setRunning(true);
    soundFX.click(soundEnabled);

    // Clone mutable working state for deterministic smooth cascade
    const gWork: (OreBlock | null)[][] = freshGrid.map((row) => row.map((b) => (b ? {...b} : null)));
    const pWork: ColumnPrize[] = freshPrizes.map((p) => ({...p}));
    const tWork: TrayTool[] = freshTray.map((t) => ({...t}));
    let totalWon = 0;

    const stepTool = (idx: number) => {
      if (idx >= tWork.length) {
        setRunning(false);
        setRoundWin(totalWon);
        if (totalWon > 0) {
          creditWin(round2(totalWon), 'Выигрыш Кирка', 'Пробиты шахты с подарками');
          soundFX.win(soundEnabled);
          showToast(`Добыто подарков на +${formatStars(totalWon)} Stars!`, 'emerald');
        } else {
          soundFX.crash(soundEnabled);
          showToast('Инструменты сломались — попробуйте ещё раз', 'red');
        }
        return;
      }

      const tool = tWork[idx];
      tWork[idx] = {...tool, active: true};
      setTray(tWork.map((t) => ({...t})));

      timerRef.current = window.setTimeout(() => {
        const col = tool.col;
        let power = TOOL_POWER[tool.kind];

        if (tool.kind === 'enchanted') {
          // Enchanted book blasts first hit block + 3x3 area!
          const hitRow = gWork.findIndex((row) => row[col] !== null);
          const centerR = hitRow === -1 ? ROWS - 1 : hitRow;
          setBlastPos({r: centerR, c: col, id: Date.now()});
          soundFX.gem(soundEnabled);
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = centerR + dr;
              const nc = col + dc;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && gWork[nr][nc]) {
                const blk = gWork[nr][nc]!;
                const nextHp = blk.hp - (dr === 0 && dc === 0 ? 4 : 2);
                if (nextHp <= 0) gWork[nr][nc] = null;
                else gWork[nr][nc] = {...blk, hp: nextHp, hitFlash: blk.hitFlash + 1};
              }
            }
          }
        } else {
          // Strike downward through the column until tool power runs out
          let r = 0;
          let hitAny = false;
          while (r < ROWS && power > 0) {
            const blk = gWork[r][col];
            if (blk) {
              hitAny = true;
              const deal = Math.min(power, blk.hp);
              power -= deal;
              const nextHp = blk.hp - deal;
              if (nextHp <= 0) {
                gWork[r][col] = null;
              } else {
                gWork[r][col] = {...blk, hp: nextHp, hitFlash: blk.hitFlash + 1};
              }
            }
            r++;
          }
          if (hitAny) soundFX.click(soundEnabled);
        }

        // Check if any column is fully cleared to unlock its gift!
        for (let c = 0; c < COLS; c++) {
          if (!pWork[c].claimed && gWork.every((row) => row[c] === null)) {
            pWork[c] = {...pWork[c], claimed: true};
            totalWon += pWork[c].stars;
            soundFX.gem(soundEnabled);
          }
        }

        tWork[idx] = {...tool, active: false, used: true};
        setGrid(gWork.map((row) => row.map((b) => (b ? {...b} : null))));
        setPrizes(pWork.map((p) => ({...p})));
        setTray(tWork.map((t) => ({...t})));

        timerRef.current = window.setTimeout(() => stepTool(idx + 1), 160);
      }, 170);
    };

    stepTool(0);
  };

  return (
    <div className="max-w-[560px] mx-auto space-y-3">
      {/* Main Vertical Ore-Shaft Scene (matches reference screenshot) */}
      <div className="relative rounded-[28px] overflow-hidden border border-white/15 shadow-2xl bg-gradient-to-b from-[#0b1f2e] via-[#4b728e] to-[#7fa3bd]">
        {/* Top Aurora Pixel Accent */}
        <div
          aria-hidden="true"
          className="h-5 w-full bg-gradient-to-r from-[#0e3f2d] via-[#19f0a4]/40 to-[#145369] border-b border-white/10 relative overflow-hidden"
        >
          <div className="absolute inset-0 opacity-40" style={{backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.2) 0 4px, transparent 4px 14px)'}} />
        </div>

        {/* Faint blocky mountains silhouette */}
        <svg viewBox="0 0 400 120" className="absolute bottom-24 inset-x-0 w-full h-32 opacity-22 pointer-events-none" aria-hidden="true">
          <path d="M0 120 L0 82 L32 82 L32 58 L72 58 L72 78 L112 78 L112 120 Z" fill="#1e293b" />
          <path d="M270 120 L270 72 L305 72 L305 42 L348 42 L348 64 L400 64 L400 120 Z" fill="#1e293b" />
        </svg>

        <div className="relative z-10 px-3 sm:px-6 pt-3 pb-4 space-y-2.5">
          {/* Header status */}
          <div className="flex items-center justify-between text-xs font-extrabold text-white/95 drop-shadow">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
              Шахта «Кирка»
            </span>
            <span className="font-mono-num text-amber-200">
              {roundWin !== null
                ? roundWin > 0
                  ? `+${formatStars(roundWin)} ★`
                  : 'Без приза'
                : running
                ? 'Копаем...'
                : '5×6 руды'}
            </span>
          </div>

          {/* Top 5×3 Tool Tray */}
          <div className="rounded-xl bg-white/92 p-1.5 border-2 border-slate-300 shadow-lg max-w-[330px] mx-auto">
            <div className="grid grid-cols-5 gap-1">
              {Array.from({length: 15}, (_, idx) => {
                const tool = tray[idx];
                return (
                  <div
                    key={tool?.id || `empty-${idx}`}
                    title={tool ? TOOL_LABEL[tool.kind] : ''}
                    className={`aspect-square rounded-md border flex items-center justify-center transition-all ${
                      tool?.active
                        ? 'bg-amber-200 border-amber-500 scale-110 shadow-md z-10'
                        : tool?.used
                        ? 'bg-slate-100/70 border-slate-200 opacity-30 scale-90'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    {tool && <PixelPickaxeSvg kind={tool.kind} className="w-8 h-8 sm:w-9 sm:h-9" />}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Main 5×6 Ore Shaft */}
          <div className="relative max-w-[330px] mx-auto">
            <div className="grid grid-cols-5 gap-1">
              {grid.map((row, r) =>
                row.map((blk, c) => (
                  <PixelOreBlock key={`${r}-${c}`} block={blk} />
                )),
              )}
            </div>

            {/* Enchanted Book Blast Overlay */}
            <AnimatePresence>
              {blastPos && (
                <motion.div
                  key={blastPos.id}
                  initial={{opacity: 0.9, scale: 0.4}}
                  animate={{opacity: 0, scale: 2.2}}
                  exit={{opacity: 0}}
                  transition={{duration: 0.4}}
                  onAnimationComplete={() => setBlastPos(null)}
                  style={{
                    left: `${(blastPos.c + 0.5) * 20}%`,
                    top: `${(blastPos.r + 0.5) * (100 / ROWS)}%`,
                  }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full bg-fuchsia-400/70 blur-md"
                />
              )}
            </AnimatePresence>
          </div>

          {/* Bottom 5 Column Gift Prizes */}
          <div className="max-w-[330px] mx-auto grid grid-cols-5 gap-1 pt-1">
            {prizes.map((p) => (
              <motion.div
                key={p.col}
                animate={p.claimed ? {y: [0, -8, 0], scale: [1, 1.15, 1.05]} : {y: 0, scale: 1}}
                transition={{duration: 0.35}}
                className={`flex flex-col items-center rounded-xl py-1 px-0.5 transition-all ${
                  p.claimed
                    ? 'bg-[#19f0a4]/25 ring-2 ring-[#19f0a4]'
                    : 'bg-transparent'
                }`}
              >
                <GiftIcon name={p.giftIcon} className="w-10 h-10 sm:w-11 sm:h-11 drop-shadow-md" />
                <span
                  className={`mt-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-black tabular-nums leading-none flex items-center gap-0.5 ${
                    p.claimed
                      ? 'bg-[#19f0a4] text-[#05291c]'
                      : 'bg-black/75 text-white'
                  }`}
                >
                  {formatStars(p.stars)}
                  <StarGlyph className={`w-2.5 h-2.5 ${p.claimed ? 'text-[#05291c]' : 'text-[#f5b935]'}`} />
                </span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Bottom Grass-Block Control Bar (matches reference screenshot) */}
        <div className="relative bg-gradient-to-b from-[#b45309] to-[#78350f] border-t-[10px] border-[#65a30d] px-4 py-4">
          <div className="grid grid-cols-3 items-center gap-2">
            {/* Balance */}
            <div className="text-left">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-100/90">Баланс</p>
              <p className="text-base sm:text-lg font-black text-white tabular-nums flex items-center gap-1 mt-0.5">
                {formatStars(balance)}
                <StarGlyph className="w-4 h-4 text-[#f5b935]" />
              </p>
            </div>

            {/* Big circular Play button */}
            <div className="flex justify-center">
              <motion.button
                type="button"
                whileHover={{scale: 1.06}}
                whileTap={{scale: 0.92}}
                disabled={running}
                onClick={startRound}
                className="w-16 h-16 rounded-full bg-white/18 hover:bg-white/28 border-2 border-white/80 backdrop-blur-sm flex items-center justify-center shadow-xl cursor-pointer disabled:opacity-50"
                aria-label="Запустить раунд Кирка"
              >
                <Play className="w-7 h-7 text-white fill-white ml-1" />
              </motion.button>
            </div>

            {/* Stake stepper */}
            <div className="text-right">
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-100/90">Ставка</p>
              <div className="flex items-center justify-end gap-1.5 mt-0.5">
                <button
                  type="button"
                  disabled={running}
                  onClick={() => changeBet(bet - 50)}
                  className="w-6 h-6 rounded bg-black/35 hover:bg-black/55 text-white text-xs font-black cursor-pointer disabled:opacity-40"
                >
                  ▼
                </button>
                <span className="text-sm sm:text-base font-black text-white tabular-nums">
                  {formatStars(bet)}
                </span>
                <button
                  type="button"
                  disabled={running}
                  onClick={() => changeBet(bet + 50)}
                  className="w-6 h-6 rounded bg-black/35 hover:bg-black/55 text-white text-xs font-black cursor-pointer disabled:opacity-40"
                >
                  ▲
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Bet Presets */}
      <div className="grid grid-cols-4 gap-2">
        {[50, 100, 250, 500].map((preset) => (
          <button
            key={preset}
            type="button"
            disabled={running}
            onClick={() => changeBet(preset)}
            className={`h-10 rounded-xl text-xs font-extrabold tabular-nums transition-colors cursor-pointer disabled:opacity-50 ${
              bet === preset
                ? 'bg-[#19f0a4]/20 text-[#19f0a4] border border-[#19f0a4]/40'
                : 'bg-[#12181a] hover:bg-[#1b2427] text-white border border-white/[0.08]'
            }`}
          >
            {preset} ★
          </button>
        ))}
      </div>

      <p className="text-center text-[11px] text-[#8b9a9e]">
        14 случайных инструментов пробивают шахту 5×6. Зачарованная книга взрывает область 3×3!
      </p>
    </div>
  );
}
