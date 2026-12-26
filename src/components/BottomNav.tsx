import {motion} from 'framer-motion';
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
  return (
    <nav
      className="lg:hidden fixed bottom-3 left-3 right-3 z-40 rounded-full bg-[#101618]/92 backdrop-blur-xl border border-white/[0.11] shadow-[0_14px_38px_rgba(0,0,0,0.75)] p-1.5"
      aria-label="Основная навигация"
    >
      <div className="grid grid-cols-5 items-center gap-0.5">
        {BASE_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`relative flex flex-col items-center justify-center min-h-[50px] rounded-full transition-colors cursor-pointer ${
                active ? 'text-[#19f0a4]' : 'text-[#8b9a9e] hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="mobileNavActivePill"
                  transition={{type: 'spring', stiffness: 420, damping: 32}}
                  className="absolute inset-0 rounded-full bg-[#19f0a4]/14 border border-[#19f0a4]/25"
                />
              )}
              <div className="relative z-10">
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 2} />
                {item.id === 'support' && unreadSupport > 0 && (
                  <span className="absolute -top-1 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#19f0a4] text-[#041911] text-[10px] font-extrabold flex items-center justify-center">
                    {unreadSupport}
                  </span>
                )}
              </div>
              <span className="relative z-10 text-[10px] font-semibold mt-0.5 leading-none whitespace-nowrap">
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
