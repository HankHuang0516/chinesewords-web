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

export const SPOKEN_PAUSE = '\u0000';
let speechGap: ReturnType<typeof setTimeout> | undefined;

const CLIP = /\[\[([^\]]+)\]\]/;

/** 念一段話。文字裡的 [[audio/xxx.mp3]] 會播那個錄音檔（例如教育部的注音符號讀音），其餘用語音合成念，照順序接著播。 */
export function say(text: string, onDone?: () => void): void {
  const settings = currentSettings();
  if (!settings.voice) return;
  if (CLIP.test(text) || text.includes(SPOKEN_PAUSE)) {
    sayParts(text.split(/(\u0000|\[\[[^\]]+\]\])/).filter(part => part.trim()), onDone);
    return;
  }
  if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') { stopSaying(); return; }
  const clean = text.replace(/[，。！？、；：「」『』（）]/g, ' ').trim();
  if (!clean) return;
  stopSaying();
  const id = playbackId;
  utter(clean, onDone ? () => { if (id === playbackId && currentSettings().voice) onDone(); } : undefined);
}

function utter(clean: string, onEnd?: () => void): void {
  if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') { onEnd?.(); return; }
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = 'zh-TW';
  u.rate = SPEED_RATE[currentSettings().speed];
  const v = pickVoice();
  if (v) u.voice = v;
  if (onEnd) { u.onend = onEnd; u.onerror = onEnd; }
  window.speechSynthesis.speak(u);
}

function sayParts(parts: string[], onDone?: () => void): void {
  stopSaying();
  const id = playbackId;
  let i = 0;
  const next = () => {
    if (playbackId !== id || !currentSettings().voice) return;
    if (i >= parts.length) { if (currentSettings().voice) onDone?.(); return; }
    const part = parts[i++];
    if (part === SPOKEN_PAUSE) { speechGap = setTimeout(next, 300); return; }
    const clip = CLIP.exec(part)?.[1];
    if (!clip) {
      const clean = part.replace(/[，。！？、；：「」『』（）]/g, ' ').trim();
      if (clean) utter(clean, next); else next();
      return;
    }
    if (typeof Audio === 'undefined') { next(); return; }
    const audio = feedbackAudio ??= new Audio();
    let moved = false;
    const go = () => { if (moved || playbackId !== id) return; moved = true; audio.onended = null; audio.onerror = null; next(); };
    audio.onended = go;
    audio.onerror = go;
    audio.volume = 1;
    audio.playbackRate = 1;
    audio.src = `${import.meta.env.BASE_URL}${clip}`;
    audio.play().catch(go);
  };
  next();
}

export function stopSaying(): void {
  playbackId += 1;
  clearTimeout(speechGap);
  speechGap = undefined;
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
