// 語音：提示句與代表詞用 AI 生成錄音（Vivian，public/voice/bpmf/），
// 回饋由陪伴角色圓圓用自己的固定聲音念（public/voice/companions/yuanyuan/），
// 注音符號本身維持教育部錄音（[[audio/bpmf/...]]），查不到錄音才退回瀏覽器朗讀。
import { SPEED_RATE, currentSettings } from '../settings/settings';
import type { FeedbackKind } from './feedback-manifest';
import { createLineRotation, type CompanionLine, type CompanionLineCategory } from '../companions/lines';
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

const CLIP = /\[\[([^\]]+)\]\]/;

let audioElement: HTMLAudioElement | null = null;
let playbackId = 0;
const failedRecordings = new Set<string>();

interface VoiceIndex { version: string; files: Record<string, string> }
let indexPromise: Promise<VoiceIndex | null> | null = null;
function loadIndex(): Promise<VoiceIndex | null> {
  indexPromise ??= fetch(`${import.meta.env.BASE_URL}voice/bpmf/index.json`)
    .then((res) => (res.ok ? res.json() as Promise<VoiceIndex> : null))
    .catch(() => null);
  return indexPromise;
}

async function findRecording(text: string): Promise<{ url: string; key: string } | null> {
  const index = await loadIndex();
  if (!index || !Object.prototype.hasOwnProperty.call(index.files, text)) return null;
  const path = index.files[text];
  return { url: `${import.meta.env.BASE_URL}voice/${path}?v=${index.version}`, key: path };
}

type Part = { kind: 'text' | 'clip'; value: string };

/** 念一段話。[[audio/xxx.mp3]] 播教育部注音錄音，其餘文字先查 AI 錄音、查不到退回瀏覽器朗讀，照順序接著播。 */
export function say(text: string): void {
  if (!currentSettings().voice) return;
  const parts: Part[] = text.split(/(\[\[[^\]]+\]\])/).filter((part) => part.trim()).map((part) => {
    const clip = CLIP.exec(part)?.[1];
    return clip ? { kind: 'clip', value: clip } : { kind: 'text', value: part };
  });
  playParts(parts);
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

function playParts(parts: Part[], voiceOverride?: (text: string) => string | undefined) {
  if (!currentSettings().voice) return;
  stopSaying();
  const id = playbackId;
  const active = () => playbackId === id && currentSettings().voice;
  let i = 0;
  const next = () => {
    if (!active()) return;
    const part = parts[i++];
    if (!part) return;
    if (part.kind === 'clip') {
      playFile(`${import.meta.env.BASE_URL}${part.value}`, 1, active, next, next);
      return;
    }
    const fallback = () => { if (active()) utter(part.value, next); };
    const override = i === 1 ? voiceOverride?.(part.value) : undefined;
    const playRecording = (recording: { url: string; key: string } | null, onFail: () => void) => {
      if (!active()) return;
      if (!recording || failedRecordings.has(recording.key)) { onFail(); return; }
      playFile(recording.url, SPEED_RATE[currentSettings().speed] / SPEED_RATE.mid, active, next, () => {
        failedRecordings.add(recording.key);
        onFail();
      });
    };
    if (override) {
      // 圓圓錄音失敗：先退回 Vivian 查表，再退回瀏覽器朗讀。
      playRecording({ url: override, key: override }, () => {
        void findRecording(part.value).then((recording) => playRecording(recording, fallback), fallback);
      });
    } else {
      void findRecording(part.value).then((recording) => playRecording(recording, fallback), fallback);
    }
  };
  next();
}

const decodedRecordings = new Map<string, Promise<string>>();

/** .mp3.b64 是單行 base64 文字檔（connector 推不了二進位）；解碼成 blob URL 播放並快取。 */
function resolveRecordingUrl(url: string): Promise<string> {
  const path = url.split('?')[0];
  if (!path.endsWith('.mp3.b64')) return Promise.resolve(url);
  let promise = decodedRecordings.get(url);
  if (!promise) {
    promise = fetch(url)
      .then(async (res) => {
        if (!res.ok) throw new Error(`recording ${res.status}`);
        const binary = atob((await res.text()).trim());
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
      })
      .catch((error) => {
        decodedRecordings.delete(url);
        throw error;
      });
    decodedRecordings.set(url, promise);
  }
  return promise;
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
  void resolveRecordingUrl(url).then((resolved) => {
    if (!active() || finished) return;
    audio.onended = () => settle(next);
    audio.onerror = () => settle(fallback);
    audio.volume = 1;
    audio.src = resolved;
    audio.playbackRate = rate;
    audio.preservesPitch = true;
    void audio.play().catch((error: unknown) => {
      // A gesture restriction is not a missing file. Replay remains available.
      settle(error instanceof DOMException && error.name === 'NotAllowedError' ? undefined : fallback);
    });
  }, () => settle(fallback));
}

export function stopSaying(): void {
  playbackId++;
  if (audioElement) {
    audioElement.onerror = null;
    audioElement.onended = null;
    audioElement.pause();
    audioElement.currentTime = 0;
  }
  window.speechSynthesis?.cancel();
}

// 回饋由陪伴角色圓圓用自己的固定聲音念，照 lines.md 分類輪替不連續重複：
// 第一次錯 wrong1、連續第二次錯 wrong2（幫孩子說出情緒）、答對 correct、
// 完成 correct、 心用完 rest。detail 句維持 Vivian 錄音，作為第二段播放。
const feedbackRotation = createLineRotation(new Date().getDate());
let consecutiveWrong = 0;

export function sayFeedback(kind: FeedbackKind, detail?: string): void {
  if (!currentSettings().voice) return;
  let category: CompanionLineCategory;
  if (kind === 'wrong') {
    consecutiveWrong += 1;
    category = consecutiveWrong >= 2 ? 'wrong2' : 'wrong1';
  } else {
    consecutiveWrong = 0;
    category = 'correct';
  }
  sayCompanionLine(feedbackRotation(category), detail);
}

/** 心用完或休息：圓圓 rest 分類台詞。 */
export function sayRestLine(detail?: string): void {
  if (!currentSettings().voice) return;
  consecutiveWrong = 0;
  sayCompanionLine(feedbackRotation('rest'), detail);
}

// 圓圓台詞（9 分類 40 句）：固定聲音 .mp3.b64，帶 ?v= 版本參數也要解碼播放
// （resolveRecordingUrl 先切掉 ? 再判 .mp3.b64）。錄音失敗才退回瀏覽器朗讀。
export function companionLineUrl(line: CompanionLine): string {
  return `${import.meta.env.BASE_URL}voice/companions/yuanyuan/${line.file}?v=101`;
}

export function sayCompanionLine(line: CompanionLine, detail?: string): void {
  if (!currentSettings().voice) return;
  const url = companionLineUrl(line);
  playParts(
    detail
      ? [{ kind: 'text', value: line.text }, { kind: 'text', value: detail }]
      : [{ kind: 'text', value: line.text }],
    () => url,
  );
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
    audio.volume = 0;
    audio.src = SILENT_AUDIO;
    audio.play().catch(() => {});
  }
}
