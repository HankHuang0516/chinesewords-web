// Web Speech API：優先台灣國語聲音；速度照設定（預設 0.8）；新的念之前先停舊的。
import { SPEED_RATE, currentSettings } from '../settings/settings';
import { createFeedbackRotation, type FeedbackKind } from './feedback-manifest';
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

export function hasTaiwanVoice(): boolean {
  const voices = window.speechSynthesis?.getVoices() ?? [];
  return voices.some(
    (v) => v.lang === 'zh-TW' || /Taiwan|臺灣|台灣|HsiaoChen|美佳|Mei-Jia/i.test(v.name),
  );
}

export function say(text: string, onDone?: () => void): void {
  if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') { stopSaying(); return; }
  const settings = currentSettings();
  if (!settings.voice) return;
  const clean = text.replace(/[，。！？、；：「」『』（）]/g, ' ').trim();
  if (!clean) return;
  stopSaying();
  const id = playbackId;
  const u = new SpeechSynthesisUtterance(clean);
  if (onDone) u.onend = () => { if (id === playbackId && currentSettings().voice) onDone(); };
  u.lang = 'zh-TW';
  u.rate = SPEED_RATE[settings.speed];
  const v = pickVoice();
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
}

export function stopSaying(): void {
  playbackId += 1;
  if (feedbackAudio) {
    feedbackAudio.onerror = null;
    feedbackAudio.onended = null;
    feedbackAudio.pause();
  }
  window.speechSynthesis?.cancel();
}

let feedbackAudio: HTMLAudioElement | null = null;
let playbackId = 0;
declare const __FEEDBACK_FILES__: string[];
const feedbackFiles = new Set(__FEEDBACK_FILES__);
const nextFeedback = createFeedbackRotation();

export function sayFeedback(kind: FeedbackKind, detail?: string): void {
  if (!currentSettings().voice) return;
  stopSaying();
  const id = playbackId;
  const { file, text } = nextFeedback(kind);
  const fallback = detail ? text + '。' + detail : text;
  if (!feedbackFiles.has(file) || typeof Audio === 'undefined') { say(fallback); return; }

  const audio = feedbackAudio ??= new Audio();
  const useFallback = () => {
    if (playbackId !== id) return;
    stopSaying();
    say(fallback);
  };
  audio.onerror = useFallback;
  if (detail) audio.onended = () => { if (playbackId === id && currentSettings().voice) say(detail); };
  audio.volume = 1;
  audio.playbackRate = SPEED_RATE[currentSettings().speed];
  audio.src = `${import.meta.env.BASE_URL}audio/feedback/${file}`;
  audio.play().catch(useFallback);
}

let warmed = false;
const SILENT_AUDIO = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';

/** Call inside a trusted gesture. An engine that still blocks audio keeps the replay button. */
export function unlockSpeech(): void {
  if (warmed || !currentSettings().voice) return;
  warmed = true;
  const synth = window.speechSynthesis;
  if (synth && typeof SpeechSynthesisUtterance !== 'undefined') {
    synth.resume();
    const warmUp = new SpeechSynthesisUtterance('。');
    warmUp.lang = 'zh-TW';
    warmUp.volume = 0;
    synth.speak(warmUp);
  }
  if (typeof Audio !== 'undefined') {
    const audio = feedbackAudio ??= new Audio();
    audio.volume = 0;
    audio.src = SILENT_AUDIO;
    audio.play().catch(() => {});
  }
}
