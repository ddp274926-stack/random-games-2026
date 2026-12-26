import {motion} from 'framer-motion';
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
    <header className="sticky top-0 z-30 bg-[#070b0d]/85 backdrop-blur-xl border-b border-white/[0.06]">
      <div className="h-[58px] px-3.5 sm:px-5 lg:px-6 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          {onBack ? (
            <motion.button
              type="button"
              whileTap={{scale: 0.94}}
              onClick={onBack}
              className="flex items-center gap-1.5 h-10 px-3 rounded-full bg-white/[0.07] hover:bg-white/[0.13] text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{backLabel || 'Назад'}</span>
            </motion.button>
          ) : (
            <motion.button
              type="button"
              whileTap={{scale: 0.94}}
              onClick={onOpenProfile}
              className="flex items-center gap-2.5 rounded-full hover:opacity-95 transition-opacity shrink-0 cursor-pointer"
              aria-label="Открыть профиль"
            >
              <VortexLogoMark className="w-9 h-9" />
              <span className="hidden sm:inline font-display text-sm font-bold tracking-tight text-white whitespace-nowrap lg:hidden">
                Vortex Stars
              </span>
            </motion.button>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <motion.button
            type="button"
            whileTap={{scale: 0.9}}
            onClick={onOpenAdminLock}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              adminUnlocked
                ? 'bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 text-amber-300'
                : 'bg-white/[0.06] hover:bg-white/[0.12] text-slate-400 hover:text-white'
            }`}
            aria-label={adminUnlocked ? 'Открыть панель управления' : 'Служебный доступ'}
            title={adminUnlocked ? 'Панель управления разблокирована' : 'Служебный вход'}
          >
            {adminUnlocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          </motion.button>

          <motion.button
            type="button"
            whileTap={{scale: 0.9}}
            onClick={onOpenSettings}
            className="w-9 h-9 rounded-full bg-white/[0.07] hover:bg-white/[0.13] flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
            aria-label="Настройки"
          >
            <Settings className="w-4 h-4" />
          </motion.button>

          <motion.button
            type="button"
            whileTap={{scale: 0.94}}
            onClick={onOpenConnect}
            className={`h-9 px-3 rounded-full text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              walletConnected
                ? 'bg-[#19f0a4]/15 text-[#19f0a4] border border-[#19f0a4]/30'
                : 'bg-[#29a3f2] hover:bg-[#3cb1fa] text-white'
            }`}
          >
            <TonGlyph className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">{walletConnected ? 'TON подключён' : 'Подключить'}</span>
            <span className="xs:hidden">TON</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{scale: 0.95}}
            onClick={onOpenWallet}
            className="h-9 px-3 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.1] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Пополнить баланс Stars"
          >
            <span className="w-5 h-5 rounded-full bg-[#f5b935] text-[#2c1a00] flex items-center justify-center shrink-0">
              <StarGlyph className="w-3 h-3" />
            </span>
            <motion.span
              key={Math.round(balance * 100)}
              initial={{scale: 1.18, color: '#19f0a4'}}
              animate={{scale: 1, color: '#ffffff'}}
              transition={{duration: 0.35, ease: [0.16, 1, 0.3, 1]}}
              className="text-xs sm:text-sm font-bold tabular-nums"
            >
              {formatStars(balance)} <span className="text-slate-300 font-semibold hidden sm:inline">Stars</span>
            </motion.span>
          </motion.button>
        </div>
      </div>

      {garlandEnabled && (
        <div className="relative h-3 w-full overflow-hidden pointer-events-none select-none" aria-hidden="true">
          <svg viewBox="0 0 1200 22" preserveAspectRatio="none" className="w-full h-full">
            <path
              d="M0 4 Q 150 18 300 5 T 600 6 T 900 5 T 1200 6"
              fill="none"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="1.2"
            />
            {[
              {x: 45, c: '#38bdf8', cls: 'animate-bulb-1'},
              {x: 135, c: '#fde68a', cls: 'animate-bulb-2'},
              {x: 225, c: '#19f0a4', cls: 'animate-bulb-3'},
              {x: 315, c: '#38bdf8', cls: 'animate-bulb-2'},
              {x: 405, c: '#fde68a', cls: 'animate-bulb-1'},
              {x: 495, c: '#19f0a4', cls: 'animate-bulb-3'},
              {x: 585, c: '#38bdf8', cls: 'animate-bulb-1'},
              {x: 675, c: '#fde68a', cls: 'animate-bulb-3'},
              {x: 765, c: '#19f0a4', cls: 'animate-bulb-2'},
              {x: 855, c: '#38bdf8', cls: 'animate-bulb-1'},
              {x: 945, c: '#fde68a', cls: 'animate-bulb-2'},
              {x: 1035, c: '#19f0a4', cls: 'animate-bulb-3'},
              {x: 1125, c: '#38bdf8', cls: 'animate-bulb-2'},
            ].map((b) => (
              <g key={b.x} className={b.cls}>
                <circle cx={b.x} cy="12" r="7" fill={b.c} opacity="0.24" />
                <ellipse cx={b.x} cy="11" rx="2.4" ry="3.8" fill={b.c} />
              </g>
            ))}
          </svg>
        </div>
      )}
    </header>
  );
}
