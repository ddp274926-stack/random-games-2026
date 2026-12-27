import {useEffect, useRef, useState} from 'react';
import {motion, useMotionValue, useSpring} from 'framer-motion';
import {BarChart3, Box, Home, LifeBuoy, ShieldCheck, User} from 'lucide-react';
import {ROLE_META} from '../data/catalog';
import type {MainTab, StaffRole} from '../types/app';
import {VortexLogoMark} from './GiftIcon';

interface NavProps {
  activeTab: MainTab;
  unreadSupport: number;
  unreadAdminTickets: number;
  canAccessAdmin: boolean;
  activeRole: StaffRole;
  onSelect: (tab: MainTab) => void;
}

const BASE_ITEMS: Array<{id: MainTab; label: string; icon: typeof Home}> = [
  {id: 'home', label: 'Главная', icon: Home},
  {id: 'cases', label: 'Кейсы', icon: Box},
  {id: 'leaders', label: 'Лидеры', icon: BarChart3},
  {id: 'support', label: 'Поддержка', icon: LifeBuoy},
  {id: 'profile', label: 'Профиль', icon: User},
];

export function MobileBottomNav({activeTab, unreadSupport, onSelect}: NavProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number>(() =>
    Math.max(0, BASE_ITEMS.findIndex((item) => item.id === activeTab)),
  );
  const [slotWidth, setSlotWidth] = useState<number>(64);

  const rawX = useMotionValue(0);
  const springX = useSpring(rawX, {stiffness: 460, damping: 34, mass: 0.68});
  const dragScaleX = useSpring(1, {stiffness: 420, damping: 26});
  const dragScaleY = useSpring(1, {stiffness: 420, damping: 26});

  const activeIdx = Math.max(0, BASE_ITEMS.findIndex((item) => item.id === activeTab));

  // Keep track width measured accurately across resizes/orientation changes
  useEffect(() => {
    const measure = () => {
      if (!trackRef.current) return;
      const w = trackRef.current.clientWidth;
      if (w > 0) setSlotWidth(w / BASE_ITEMS.length);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // Sync pill position cleanly to active tab whenever not scrubbing
  useEffect(() => {
    if (!dragging) {
      rawX.set(activeIdx * slotWidth);
      setHoverIdx(activeIdx);
    }
  }, [activeIdx, slotWidth, dragging, rawX]);

  const clampIndex = (idx: number) => Math.max(0, Math.min(BASE_ITEMS.length - 1, idx));

  const updateFromClientX = (clientX: number, commit: boolean) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const w = rect.width;
    const perSlot = w / BASE_ITEMS.length;
    const localX = clientX - rect.left;
    const clampedCenter = Math.max(perSlot / 2, Math.min(w - perSlot / 2, localX));
    const targetX = clampedCenter - perSlot / 2;
    const idx = clampIndex(Math.floor(localX / perSlot));

    rawX.set(targetX);
    if (idx !== hoverIdx) {
      setHoverIdx(idx);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(6);
      }
    }

    if (commit) {
      rawX.set(idx * perSlot);
      onSelect(BASE_ITEMS[idx].id);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragScaleX.set(1.12);
    dragScaleY.set(1.08);
    updateFromClientX(e.clientX, false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromClientX(e.clientX, false);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
    dragScaleX.set(1);
    dragScaleY.set(1);
    updateFromClientX(e.clientX, true);
  };

  return (
    <nav
      className="lg:hidden fixed bottom-3 left-3 right-3 z-40 rounded-full bg-[#0d1416]/68 backdrop-blur-2xl backdrop-saturate-[1.85] border border-white/[0.16] shadow-[0_16px_42px_rgba(0,0,0,0.72),inset_0_1px_0.5px_rgba(255,255,255,0.24),inset_0_-1px_0.5px_rgba(255,255,255,0.06)] p-1.5"
      aria-label="Основная навигация"
    >
      {/* Subtle curved glass sheen along the top edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-5 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/40 to-transparent"
      />

      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className="relative grid grid-cols-5 items-center touch-none select-none cursor-grab active:cursor-grabbing"
      >
        {/* Sliding iOS 26 Liquid Glass Active Lens */}
        <motion.div
          aria-hidden="true"
          style={{
            width: `${100 / BASE_ITEMS.length}%`,
            x: springX,
            scaleX: dragScaleX,
            scaleY: dragScaleY,
          }}
          className="pointer-events-none absolute top-0 bottom-0 left-0 z-0"
        >
          <div
            className={`w-full h-full rounded-full transition-colors duration-200 relative overflow-hidden ${
              dragging
                ? 'bg-gradient-to-b from-white/[0.24] via-[#19f0a4]/20 to-white/[0.08] border border-white/35 shadow-[0_8px_24px_rgba(0,0,0,0.45),0_0_22px_rgba(25,240,164,0.22),inset_0_1px_1px_rgba(255,255,255,0.55)]'
                : 'bg-gradient-to-b from-white/[0.14] via-[#19f0a4]/14 to-white/[0.04] border border-white/[0.22] shadow-[0_4px_14px_rgba(0,0,0,0.35),inset_0_1px_0.5px_rgba(255,255,255,0.36)]'
            }`}
          >
            {/* Internal liquid refraction gleam */}
            <div className="absolute inset-x-2 top-0.5 h-3 rounded-full bg-gradient-to-b from-white/30 to-transparent blur-[1px]" />
          </div>
        </motion.div>

        {BASE_ITEMS.map((item, idx) => {
          const Icon = item.icon;
          const active = dragging ? hoverIdx === idx : activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`relative z-10 flex flex-col items-center justify-center min-h-[50px] rounded-full transition-colors duration-150 cursor-pointer pointer-events-none ${
                active ? 'text-[#19f0a4]' : 'text-[#9aa9ad] hover:text-white'
              }`}
            >
              <motion.div
                animate={{scale: active ? (dragging ? 1.14 : 1.06) : 1, y: active && dragging ? -1 : 0}}
                transition={{type: 'spring', stiffness: 450, damping: 28}}
                className="relative"
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                {item.id === 'support' && unreadSupport > 0 && (
                  <span className="absolute -top-1 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#19f0a4] text-[#041911] text-[10px] font-extrabold flex items-center justify-center">
                    {unreadSupport}
                  </span>
                )}
              </motion.div>
              <span className="text-[10px] font-semibold mt-0.5 leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function DesktopSidebar({
  activeTab,
  unreadSupport,
  unreadAdminTickets,
  canAccessAdmin,
  activeRole,
  onSelect,
}: NavProps) {
  const items = canAccessAdmin
    ? [...BASE_ITEMS, {id: 'admin' as MainTab, label: 'Админ-панель', icon: ShieldCheck}]
    : BASE_ITEMS;

  return (
    <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-white/[0.06] bg-[#080c0e] sticky top-0 h-screen px-4 py-5">
      <button
        type="button"
        onClick={() => onSelect('home')}
        className="flex items-center gap-3 px-2 mb-7 text-left cursor-pointer group"
      >
        <VortexLogoMark className="w-10 h-10 shrink-0 transition-transform duration-300 group-hover:rotate-6" />
        <div className="min-w-0">
          <span className="font-display text-sm font-bold tracking-tight text-white block whitespace-nowrap">
            Vortex Stars
          </span>
          <span className="text-[11px] text-[#8b9a9e] block truncate">
            {ROLE_META[activeRole].label}
          </span>
        </div>
      </button>

      <nav className="flex flex-col gap-1.5 flex-1" aria-label="Боковая навигация">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const badge =
            item.id === 'support' ? unreadSupport : item.id === 'admin' ? unreadAdminTickets : 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`relative w-full flex items-center justify-between px-3.5 h-11 rounded-2xl text-sm font-semibold transition-colors cursor-pointer ${
                active ? 'text-[#19f0a4]' : 'text-[#8b9a9e] hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="desktopNavActivePill"
                  transition={{type: 'spring', stiffness: 420, damping: 32}}
                  className={`absolute inset-0 rounded-2xl border ${
                    item.id === 'admin'
                      ? 'bg-amber-500/12 border-amber-400/25'
                      : 'bg-[#19f0a4]/12 border-[#19f0a4]/25'
                  }`}
                />
              )}
              <span className="relative z-10 flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 ${item.id === 'admin' && active ? 'text-amber-300' : ''}`}
                  strokeWidth={active ? 2.4 : 2}
                />
                <span className={`whitespace-nowrap ${item.id === 'admin' && active ? 'text-amber-300' : ''}`}>
                  {item.label}
                </span>
              </span>
              {badge > 0 && (
                <span className="relative z-10 min-w-[20px] h-5 px-1.5 rounded-full bg-[#19f0a4] text-[#041911] text-[11px] font-extrabold flex items-center justify-center">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="pt-4 border-t border-white/[0.06] text-xs text-[#6f7e82] leading-relaxed px-2">
        Рейтинг лидеров строится строго по реальному обороту ставок игроков.
      </div>
    </aside>
  );
}
