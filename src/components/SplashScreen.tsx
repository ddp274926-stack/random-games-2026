import {motion} from 'framer-motion';
import {useEffect, useState} from 'react';
import {VortexLogoMark} from './GiftIcon';

export function SplashScreen({onDone}: {onDone: () => void}) {
  const [progress, setProgress] = useState(8);

  useEffect(() => {
    const start = performance.now();
    const duration = 900;
    let raf = 0;
    const step = (now: number) => {
      const pct = Math.min(100, Math.round(((now - start) / duration) * 100));
      setProgress(Math.max(8, pct));
      if (pct < 100) {
        raf = requestAnimationFrame(step);
      } else {
        window.setTimeout(onDone, 140);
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
      exit={{opacity: 0, scale: 1.04}}
      transition={{duration: 0.35, ease: [0.16, 1, 0.3, 1]}}
      className="fixed inset-0 z-50 flex flex-col items-center justify-between vs-splash-bg p-8 cursor-pointer select-none"
      aria-label="Пропустить загрузку Vortex Stars"
    >
      <div className="w-full flex items-center justify-start">
        <span className="text-xs font-semibold tracking-wide text-emerald-100/75">Vortex Stars</span>
      </div>

      <motion.div
        initial={{scale: 0.72, opacity: 0, rotate: -8}}
        animate={{scale: 1, opacity: 1, rotate: 0}}
        transition={{type: 'spring', stiffness: 260, damping: 20}}
        className="flex flex-col items-center gap-4"
      >
        <div className="relative">
          <div className="absolute inset-0 bg-[#19f0a4]/25 blur-3xl rounded-full" />
          <VortexLogoMark className="relative w-28 h-28 drop-shadow-[0_12px_32px_rgba(25,240,164,0.35)]" />
        </div>
        <div className="text-center">
          <p className="font-display text-2xl font-extrabold tracking-tight text-white">Vortex Stars</p>
          <p className="text-xs text-emerald-200/70 mt-1">Игры · Кейсы · Рейтинг оборота</p>
        </div>
      </motion.div>

      <div className="w-full max-w-[260px] h-1.5 rounded-full bg-white/10 overflow-hidden mb-6">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-[#0cd48f] via-[#2dd4bf] to-[#38bdf8] origin-left"
          animate={{scaleX: progress / 100}}
          transition={{duration: 0.08, ease: 'linear'}}
        />
      </div>
    </motion.button>
  );
}
