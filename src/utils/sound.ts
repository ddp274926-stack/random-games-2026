let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.06, slideTo?: number) {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
  }
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

export const soundFX = {
  click(enabled: boolean) {
    if (!enabled) return;
    playTone(520, 0.05, 'triangle', 0.035, 380);
  },
  tick(enabled: boolean) {
    if (!enabled) return;
    playTone(680, 0.04, 'sine', 0.025);
  },
  win(enabled: boolean) {
    if (!enabled) return;
    playTone(523.25, 0.14, 'triangle', 0.06);
    setTimeout(() => playTone(659.25, 0.14, 'triangle', 0.06), 70);
    setTimeout(() => playTone(783.99, 0.24, 'triangle', 0.07), 140);
  },
  cashout(enabled: boolean) {
    if (!enabled) return;
    playTone(620, 0.09, 'sine', 0.06, 980);
    setTimeout(() => playTone(980, 0.18, 'triangle', 0.05), 80);
  },
  crash(enabled: boolean) {
    if (!enabled) return;
    playTone(180, 0.28, 'sawtooth', 0.06, 52);
  },
  gem(enabled: boolean) {
    if (!enabled) return;
    playTone(740, 0.11, 'sine', 0.05, 1120);
  },
};
