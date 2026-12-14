// Web Speech API：優先台灣國語聲音，速度 0.8；新的念之前先停舊的。
let voice: SpeechSynthesisVoice | null = null;
let voicePicked = false;

function pickVoice(): SpeechSynthesisVoice | null {
  if (voicePicked) return voice;
  const voices = window.speechSynthesis?.getVoices() ?? [];
  if (voices.length === 0) return null;
  voicePicked = true;
  const byName = (re: RegExp) => voices.find((v) => re.test(v.name));
  voice =
    voices.find((v) => v.lang === 'zh-TW' && /美佳|Mei-Jia/i.test(v.name)) ??
    voices.find((v) => v.lang === 'zh-TW') ??
    byName(/Taiwan|臺灣|台灣|HsiaoChen/i) ??
    voices.find((v) => v.lang.startsWith('zh')) ??
    null;
  return voice;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    voicePicked = false;
    pickVoice();
  };
}

export function say(text: string): void {
  if (!('speechSynthesis' in window)) return;
  const clean = text.replace(/[，。！？、；：「」『』（）]/g, ' ').trim();
  if (!clean) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = 'zh-TW';
  u.rate = 0.8;
  const v = pickVoice();
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
}

export function stopSaying(): void {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}
