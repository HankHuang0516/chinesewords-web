// Web Speech API：優先台灣國語聲音；速度照設定（預設 0.8）；新的念之前先停舊的。
import { SPEED_RATE, currentSettings } from '../settings/settings';
import { createFeedbackRotation, type FeedbackKind } from './feedback-manifest';
import { findRecording } from './voice-library';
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

let audioElement: HTMLAudioElement | null = null;
let playbackId = 0;
const failedRecordings = new Set<string>();
const nextFeedback = createFeedbackRotation();

type Part = { kind: 'text' | 'clip' | 'pause'; value: string };
const textPart = (value: string): Part => ({ kind: 'text', value });

/** Vivian first; education-ministry clips and deliberate pauses keep their sequence. */
export function say(text: string, onDone?: () => void): void {
  const parts: Part[] = text.split(/(\u0000|\[\[[^\]]+\]\])/).filter(part => part.trim()).map(part => {
    const clip = CLIP.exec(part)?.[1];
    return part === SPOKEN_PAUSE ? { kind: 'pause', value: '' } :
      clip ? { kind: 'clip', value: clip } : textPart(part);
  });
  playParts(parts, onDone);
}

function utter(text: string, onEnd: () => void) {
  const clean = text.replace(/[，。！？、；：「」『』（）]/g, ' ').trim();
  if (!clean || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') { onEnd(); return; }
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = 'zh-TW';
  u.rate = SPEED_RATE[currentSettings().speed];
  const v = pickVoice();
  if (v) u.voice = v;
  let finished = false;
  const done = () => { if (!finished) { finished = true; onEnd(); } };
  u.onend = done;
  u.onerror = done;
  window.speechSynthesis.speak(u);
}

function playParts(parts: Part[], onDone?: () => void, voiceOverride?: (text: string) => string | undefined) {
  if (!currentSettings().voice) return;
  stopSaying();
  const id = playbackId;
  const active = () => playbackId === id && currentSettings().voice;
  let i = 0;
  const next = () => {
    if (!active()) return;
    const part = parts[i++];
    if (!part) { onDone?.(); return; }
    if (part.kind === 'pause') { speechGap = setTimeout(next, 300); return; }
    if (part.kind === 'clip') {
      playFile(`${import.meta.env.BASE_URL}${part.value}`, 1, active, next, next);
      return;
    }
    const fallback = () => { if (active()) utter(part.value, next); };
    const override = i === 1 ? voiceOverride?.(part.value) : undefined;
    const result = override ? Promise.resolve({ url: override, key: override }) : findRecording(part.value);
    void result.then(recording => {
      if (!active()) return;
      if (!recording || failedRecordings.has(recording.key)) { fallback(); return; }
      playFile(recording.url, SPEED_RATE[currentSettings().speed] / SPEED_RATE.mid, active, next, () => {
        failedRecordings.add(recording.key);
        fallback();
      });
    }, fallback);
  };
  next();
}

function playFile(url: string, rate: number, active: () => boolean, next: () => void, fallback: () => void) {
  if (typeof Audio === 'undefined') { fallback(); return; }
  const audio = audioElement ??= new Audio();
  let finished = false;
  const settle = (action?: () => void) => {
    if (!active() || finished) return;
    finished = true;
    audio.onended = null;
    audio.onerror = null;
    action?.();
  };
  audio.onended = () => settle(next);
  audio.onerror = () => settle(fallback);
  audio.volume = 1;
  audio.src = url;
  audio.playbackRate = rate;
  audio.preservesPitch = true;
  void audio.play().catch((error: unknown) => {
    // A gesture restriction is not a missing file. Replay remains available.
    settle(error instanceof DOMException && error.name === 'NotAllowedError' ? undefined : fallback);
  });
}

export function stopSaying(): void {
  playbackId++;
  clearTimeout(speechGap);
  speechGap = undefined;
  if (audioElement) {
    audioElement.onerror = null;
    audioElement.onended = null;
    audioElement.pause();
    audioElement.currentTime = 0;
  }
  window.speechSynthesis?.cancel();
}

// Next wave can map exact feedback lines to fixed character recordings here.
// Detail text remains in Vivian and is played as a separate, cancellable part.
const feedbackCharacterVoices: Readonly<Record<string, string>> = {};
export function sayFeedback(kind: FeedbackKind, detail?: string): void {
  if (!currentSettings().voice) return;
  const { text } = nextFeedback(kind);
  playParts(detail ? [textPart(text), textPart(detail)] : [textPart(text)],
    undefined, line => feedbackCharacterVoices[line]);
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
    const audio = audioElement ??= new Audio();
    if (!audio.paused) return;
    const id = playbackId;
    audio.volume = 0;
    audio.src = SILENT_AUDIO;
    void audio.play().catch((error: unknown) => {
      if (playbackId === id && error instanceof DOMException && error.name === 'NotAllowedError') warmed = false;
    });
  }
}
