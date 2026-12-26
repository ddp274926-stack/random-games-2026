import {motion} from 'framer-motion';
import {useEffect, useState} from 'react';
import {VortexLogoMark} from './GiftIcon';

export function SplashScreen({onDone}: {onDone: () => void}) {
  const [progress, setProgress] = useState(12);

  useEffect(() => {
    const start = performance.now();
    const duration = 700;
    let raf = 0;
    const step = (now: number) => {
      const pct = Math.min(100, Math.round(((now - start) / duration) * 100));
      setProgress(Math.max(12, pct));
      if (pct < 100) {
        raf = requestAnimationFrame(step);
      } else {
        window.setTimeout(onDone, 100);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [onDone]);

  return (
    <motion.button
      type="button"
      onClick={onDone}
      initial={{opacity: 1}}
      exit={{opacity: 0}}
      transition={{duration: 0.25, ease: [0.16, 1, 0.3, 1]}}
      className="fixed inset-0 z-50 flex flex-col items-center justify-between vs-splash-bg p-8 cursor-pointer select-none"
      aria-label="Пропустить загрузку Vortex Bet"
    >
      <div className="w-full flex items-center justify-start">
        <span className="text-xs font-semibold tracking-wide text-[#8b95a5]">Vortex Bet</span>
      </div>

      <motion.div
        initial={{scale: 0.92, opacity: 0}}
        animate={{scale: 1, opacity: 1}}
        transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
        className="flex flex-col items-center gap-3.5"
      >
        <VortexLogoMark className="w-20 h-20" />
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold tracking-tight text-white">Vortex Bet</p>
          <p className="text-xs text-[#8b95a5] mt-1">NFT-подарки · Кейсы · Мини-игры</p>
        </div>
      </motion.div>

      <div className="w-full max-w-[220px] h-1 rounded-sm bg-white/[0.08] overflow-hidden mb-6">
        <motion.div
          className="h-full bg-[#16d88e] origin-left"
          animate={{scaleX: progress / 100}}
          transition={{duration: 0.08, ease: 'linear'}}
        />
      </div>
    </motion.button>
  );
}
