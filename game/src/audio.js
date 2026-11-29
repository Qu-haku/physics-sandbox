const VOICES = {
  thud: ['sine', 100, 32, .12, .2],
  crack: ['triangle', 380, 74, .09, .12],
  snap: ['sawtooth', 620, 110, .07, .08],
  boom: ['triangle', 72, 19, .48, .42],
  clink: ['sine', 1280, 510, .17, .12]
};

export function createAudio() {
  let context;
  let muted = false;
  let last = -1;
  function tone(shape, high, low, duration, volume, delay = 0) {
    if (!context || muted || context.state !== 'running') return;
    const when = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(high, when);
    oscillator.frequency.exponentialRampToValueAtTime(low, when + duration);
    gain.gain.setValueAtTime(volume, when);
    gain.gain.exponentialRampToValueAtTime(.001, when + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(when);
    oscillator.stop(when + duration);
  }
  return {
    unlock() {
      if (!window.AudioContext) return;
      context ??= new AudioContext();
      if (context.state === 'suspended') context.resume().catch(() => {});
    },
    get muted() { return muted; },
    toggle() { muted = !muted; },
    play(name) {
      if (!context || muted) return;
      if (name === 'success') {
        [392, 494, 587, 784].forEach((pitch, i) => tone('sine', pitch, pitch, .29, .13, i * .085));
      } else if (name === 'boom' || context.currentTime - last > .065) {
        tone(...VOICES[name]);
        last = context.currentTime;
      }
    }
  };
}
