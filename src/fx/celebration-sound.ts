import { currentSettings } from '../settings/settings';

let context: AudioContext | undefined;

/** From a trusted press, play a short, quiet major arpeggio without a network request. */
export function playCelebrationSound(): void {
  if (!currentSettings().voice || typeof AudioContext === 'undefined') return;
  try {
    context ??= new AudioContext();
    const audio = context;
    void audio.resume().then(() => {
      if (audio.state !== 'running' || !currentSettings().voice) return;
      const start = audio.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
        const at = start + index * .09;
        const oscillator = audio.createOscillator();
        const envelope = audio.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        envelope.gain.setValueAtTime(0, at);
        envelope.gain.linearRampToValueAtTime(.045, at + .018);
        envelope.gain.exponentialRampToValueAtTime(.001, at + .14);
        oscillator.connect(envelope).connect(audio.destination);
        oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
        oscillator.start(at);
        oscillator.stop(at + .15);
      });
    }).catch(() => {});
  } catch { /* A browser without audio support must never stop progress. */ }
}
