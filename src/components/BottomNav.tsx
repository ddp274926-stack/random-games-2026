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
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0d1015]/95 backdrop-blur-md border-t border-white/[0.08] pb-safe"
      aria-label="Основная навигация"
    >
      <div className="grid grid-cols-5 items-center h-14 px-1">
        {BASE_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`relative flex flex-col items-center justify-center min-h-[44px] h-full transition-colors cursor-pointer ${
                active ? 'text-[#16d88e]' : 'text-[#7f8a9b] hover:text-white'
              }`}
            >
              {active && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2px] rounded-b bg-[#16d88e]" />
              )}
              <div className="relative">
                <Icon className="w-[20px] h-[20px]" strokeWidth={active ? 2.3 : 1.9} />
                {item.id === 'support' && unreadSupport > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-[#16d88e] text-[#04150e] text-[9px] font-extrabold flex items-center justify-center">
                    {unreadSupport}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-semibold mt-1 leading-none whitespace-nowrap">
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
    <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-white/[0.07] bg-[#0d1015] sticky top-0 h-screen px-3.5 py-5">
      <button
        type="button"
        onClick={() => onSelect('home')}
        className="flex items-center gap-3 px-2 mb-6 text-left cursor-pointer"
      >
        <VortexLogoMark className="w-9 h-9 shrink-0" />
        <div className="min-w-0">
          <span className="font-display text-sm font-extrabold tracking-tight text-white block whitespace-nowrap">
            Vortex Bet
          </span>
          <span className="text-[11px] text-[#8b95a5] block truncate">
            {ROLE_META[activeRole].label}
          </span>
        </div>
      </button>

      <nav className="flex flex-col gap-1 flex-1" aria-label="Боковая навигация">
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
              className={`w-full flex items-center justify-between px-3 h-10 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                active
                  ? item.id === 'admin'
                    ? 'bg-amber-500/12 text-amber-300 border border-amber-400/25'
                    : 'bg-white/[0.07] text-white border border-white/[0.08]'
                  : 'text-[#8b95a5] hover:text-white hover:bg-white/[0.04] border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon
                  className={`w-4 h-4 ${
                    item.id === 'admin' && active
                      ? 'text-amber-300'
                      : active
                      ? 'text-[#16d88e]'
                      : ''
                  }`}
                  strokeWidth={active ? 2.2 : 1.9}
                />
                <span className="whitespace-nowrap">{item.label}</span>
              </span>
              {badge > 0 && (
                <span className="min-w-[20px] h-5 px-1.5 rounded-md bg-[#16d88e] text-[#04150e] text-[11px] font-extrabold flex items-center justify-center">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="pt-4 border-t border-white/[0.07] text-[11px] text-[#6d7787] leading-relaxed px-2">
        Рейтинг строится только по фактическому обороту игроков.
      </div>
    </aside>
  );
}
