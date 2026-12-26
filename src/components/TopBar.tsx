import {ArrowLeft, Lock, Settings, Unlock} from 'lucide-react';
import {formatStars} from '../store/useGameStore';
import {StarGlyph, TonGlyph, VortexLogoMark} from './GiftIcon';

interface TopBarProps {
  balance: number;
  walletConnected: boolean;
  garlandEnabled: boolean;
  adminUnlocked: boolean;
  backLabel?: string;
  onBack?: () => void;
  onOpenSettings: () => void;
  onOpenAdminLock: () => void;
  onOpenConnect: () => void;
  onOpenWallet: () => void;
  onOpenProfile: () => void;
}

export function TopBar({
  balance,
  walletConnected,
  garlandEnabled,
  adminUnlocked,
  backLabel,
  onBack,
  onOpenSettings,
  onOpenAdminLock,
  onOpenConnect,
  onOpenWallet,
  onOpenProfile,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#0b0d11]/92 backdrop-blur-md border-b border-white/[0.07]">
      <div className="h-14 px-3.5 sm:px-5 lg:px-6 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="flex items-center gap-1.5 h-10 px-3 rounded-xl bg-[#161b22] hover:bg-[#1e2530] border border-white/[0.08] text-xs sm:text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{backLabel || 'Назад'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenProfile}
              className="flex items-center gap-2.5 min-h-[40px] hover:opacity-90 transition-opacity shrink-0 cursor-pointer"
              aria-label="Открыть профиль"
            >
              <VortexLogoMark className="w-8 h-8" />
              <span className="font-display text-sm sm:text-base font-extrabold tracking-tight text-white whitespace-nowrap lg:hidden">
                Vortex Bet
              </span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenAdminLock}
            className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-colors cursor-pointer active:scale-[0.96] ${
              adminUnlocked
                ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/35 text-amber-300'
                : 'bg-[#161b22] hover:bg-[#1e2530] border-white/[0.07] text-[#8b95a5] hover:text-white'
            }`}
            aria-label={adminUnlocked ? 'Открыть панель управления' : 'Служебный доступ'}
            title={adminUnlocked ? 'Панель управления разблокирована' : 'Служебный вход'}
          >
            {adminUnlocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-10 h-10 rounded-xl bg-[#161b22] hover:bg-[#1e2530] border border-white/[0.07] flex items-center justify-center text-[#8b95a5] hover:text-white transition-colors cursor-pointer active:scale-[0.96]"
            aria-label="Настройки"
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenConnect}
            className={`h-10 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] ${
              walletConnected
                ? 'bg-[#16d88e]/12 text-[#16d88e] border-[#16d88e]/30 hover:bg-[#16d88e]/18'
                : 'bg-[#229ed9] hover:bg-[#2caae6] border-transparent text-white'
            }`}
          >
            <TonGlyph className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">{walletConnected ? 'TON' : 'Подключить'}</span>
            <span className="xs:hidden">TON</span>
          </button>

          <button
            type="button"
            onClick={onOpenWallet}
            className="h-10 px-3 rounded-xl bg-[#161b22] hover:bg-[#1e2530] border border-white/[0.1] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98]"
            aria-label="Пополнить баланс Stars"
          >
            <StarGlyph className="w-4 h-4 text-[#f5b935] shrink-0" />
            <span className="text-xs sm:text-sm font-bold text-white tabular-nums">
              {formatStars(balance)}
            </span>
            <span className="text-[#8b95a5] text-xs font-semibold hidden sm:inline">Stars</span>
          </button>
        </div>
      </div>

      {garlandEnabled && (
        <div className="relative h-2.5 w-full overflow-hidden pointer-events-none select-none" aria-hidden="true">
          <svg viewBox="0 0 1200 18" preserveAspectRatio="none" className="w-full h-full">
            <path
              d="M0 3 Q 150 14 300 4 T 600 5 T 900 4 T 1200 5"
              fill="none"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="1"
            />
            {[
              {x: 60, c: '#38bdf8', cls: 'animate-bulb-1'},
              {x: 180, c: '#f5b935', cls: 'animate-bulb-2'},
              {x: 300, c: '#16d88e', cls: 'animate-bulb-3'},
              {x: 420, c: '#38bdf8', cls: 'animate-bulb-2'},
              {x: 540, c: '#f5b935', cls: 'animate-bulb-1'},
              {x: 660, c: '#16d88e', cls: 'animate-bulb-3'},
              {x: 780, c: '#38bdf8', cls: 'animate-bulb-1'},
              {x: 900, c: '#f5b935', cls: 'animate-bulb-2'},
              {x: 1020, c: '#16d88e', cls: 'animate-bulb-3'},
              {x: 1140, c: '#38bdf8', cls: 'animate-bulb-2'},
            ].map((b) => (
              <circle key={b.x} cx={b.x} cy="9" r="2.2" fill={b.c} className={b.cls} />
            ))}
          </svg>
        </div>
      )}
    </header>
  );
}
