import { isSharedRecording, mediaUrl, sharedMediaEnabled } from '../media/shared-media';
// 語音：提示句與代表詞用 AI 生成錄音（Vivian，public/voice/bpmf/），
// 回饋由陪伴角色圓圓用自己的固定聲音念（public/voice/companions/yuanyuan/），
// 注音符號本身維持教育部錄音（[[audio/bpmf/...]]），查不到錄音才退回瀏覽器朗讀
// （只用台灣國語聲線，沒有相符聲線就不念，不退回粵語；看板 #542）。
import { SPEED_RATE, currentSettings } from '../settings/settings';
import type { FeedbackKind } from './feedback-manifest';
import { createLineRotation, type CompanionLine, type CompanionLineCategory } from '../companions/lines';
let voice: SpeechSynthesisVoice | null = null;
let voicePicked = false;

/**
 * 台灣國語聲線（qa-playbook #108，看板 #542）：只接受台灣國語。
 * 接受：lang === 'zh-TW'（台灣國語，精確相符）；lang 為 cmn-TW／cmn-Hant-TW
 * （同一種台灣國語，只是平台用 cmn 標籤回報）；名稱含 Taiwan／臺灣／台灣／
 * HsiaoChen／美佳／Mei-Jia（廠商名稱指明台灣聲線，lang 標籤不準時仍可認）。
 * 不接受：zh-HK、yue-*（粵語，例詞是國語，念出來音調全錯）；zh-CN、
 * cmn-Hans-CN（普通話，不是台灣國語，注音例詞讀音會走音）；其他 zh-* 一律不接受，
 * 不再用「任何中文聲線」退回。
 */
export function isTaiwanMandarinVoice(v: SpeechSynthesisVoice): boolean {
  if (v.lang === 'zh-TW') return true;
  if (/^cmn(-Hant)?-TW$/i.test(v.lang)) return true;
  return /Taiwan|臺灣|台灣|HsiaoChen|美佳|Mei-Jia/i.test(v.name);
}

function pickVoice(): SpeechSynthesisVoice | null {
  if (voicePicked) return voice;
  const voices = window.speechSynthesis?.getVoices() ?? [];
  if (voices.length === 0) return null;
  voicePicked = true;
  voice =
    voices.find((v) => v.lang === 'zh-TW' && /美佳|Mei-Jia/i.test(v.name)) ??
    voices.find((v) => v.lang === 'zh-TW') ??
    voices.find((v) => isTaiwanMandarinVoice(v)) ??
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
  return voices.some(isTaiwanMandarinVoice);
}

const CLIP = /\[\[([^\]]+)\]\]/;

let audioElement: HTMLAudioElement | null = null;
let playbackId = 0;

interface VoiceIndex { version: string; files: Record<string, string> }
let indexPromise: Promise<VoiceIndex | null> | null = null;
export function sharedVoiceIndex(input: unknown): VoiceIndex {
  const candidate = input as VoiceIndex;
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)
      || typeof candidate.version !== 'string' || !candidate.version.trim()
      || !candidate.files || typeof candidate.files !== 'object' || Array.isArray(candidate.files)
      || !Object.keys(candidate.files).length
      || Object.values(candidate.files).some(path => typeof path !== 'string'
        || !/^bpmf\/[A-Za-z0-9_-][A-Za-z0-9_.-]*\.mp3(?:\.b64)?$/.test(path))) {
    throw new Error('Invalid versioned BPMF voice index');
  }
  return candidate;
}
function loadIndex(): Promise<VoiceIndex | null> {
  if (!indexPromise) {
    const url = `${import.meta.env.BASE_URL}voice/bpmf/index.json`;
    // Cache successful indexes only. A transient failure must not poison
    // subsequent taps; shared releases still fail closed for each failed request.
    const controller = new AbortController();
    let timeout: ReturnType<typeof setTimeout>;
    const deadline = new Promise<never>((_, reject) => {
      timeout = setTimeout(() => {
        reject(new Error('BPMF voice index download timed out'));
        controller.abort();
      }, 15_000);
    });
    const download = fetch(url, { signal: controller.signal, ...(sharedMediaEnabled ? { redirect: 'error' as const } : {}) })
      .then(async (res) => {
        if (!res.ok) throw new Error(`BPMF voice index HTTP ${res.status}`);
        return await res.json();
      });
    const request = Promise.race([download, deadline])
      .then(data => sharedMediaEnabled ? sharedVoiceIndex(data) : data as VoiceIndex)
      .catch((error) => {
        if (indexPromise === request) indexPromise = null;
        if (sharedMediaEnabled) throw error;
        return null;
      })
      .finally(() => clearTimeout(timeout));
    indexPromise = request;
  }
  return indexPromise;
}

async function findRecording(text: string): Promise<{ url: string; key: string } | null> {
  const index = await loadIndex();
  if (!index || !Object.prototype.hasOwnProperty.call(index.files, text)) return null;
  const path = index.files[text];
  return { url: mediaUrl(`voice/${path}?v=${index.version}`), key: path };
}

type Part = { kind: 'text' | 'clip'; value: string };

/** 念一段話。[[audio/xxx.mp3]] 播教育部注音錄音，其餘文字先查 AI 錄音、查不到退回瀏覽器朗讀，照順序接著播。 */
function speechParts(text: string): Part[] {
  return text.split(/(\[\[[^\]]+\]\])/).filter((part) => part.trim()).map((part) => {
    const clip = CLIP.exec(part)?.[1];
    return clip ? { kind: 'clip', value: clip } : { kind: 'text', value: part };
  });
}

export function say(text: string, onUnavailable?: () => void): void {
  if (!currentSettings().voice) return;
  playParts(speechParts(text), undefined, onUnavailable);
}

/** 只播錄音、查不到就回報不可用（11–20 關老師錄音，不以 TTS 代替，看板卡 1632）。 */
export function sayRecordingOnly(text: string, onUnavailable?: () => void): void {
  sayRecordingSequence([{ kind: 'recording', text }], onUnavailable);
}

export type RecordingPart =
  | { kind: 'recording'; text: string }
  | { kind: 'clip'; path: string };

/** 依序接播多段錄音（問法→目標、調名→跟讀）：前段播完才播下一段，不互相取消。
 *  任一段查不到／播失敗回報不可用並接著播下一段；不以 TTS 代替。 */
export function sayRecordingSequence(
  parts: RecordingPart[], onUnavailable?: () => void, onEnd?: () => void,
): void {
  if (!currentSettings().voice) { onUnavailable?.(); onEnd?.(); return; }
  stopSaying();
  const id = playbackId;
  const active = () => playbackId === id && currentSettings().voice;
  let i = 0;
  const next = () => {
    if (!active()) return;
    const part = parts[i++];
    if (!part) { onEnd?.(); return; }
    const fail = () => { if (active()) { onUnavailable?.(); next(); } };
    if (part.kind === 'clip') {
      try {
        playFile(mediaUrl(part.path), 1, active, next, fail);
      } catch { fail(); }
      return;
    }
    void findRecording(part.text).then((recording) => {
      if (!active()) return;
      if (!recording) { fail(); return; }
      playFile(recording.url, SPEED_RATE[currentSettings().speed] / SPEED_RATE.mid, active, next, fail);
    }, fail);
  };
  next();
}

/** Fetch/decode the indexed word recordings while the orientation notice
 * speaks (and while a quiz symbol plays). Uses the existing shared-media
 * resolver and promise cache; never creates a player or interrupts speech.
 * Failed prefetches remain retryable through the ordinary playback path. */
export async function preparePromptSpeech(text: string): Promise<void> {
  if (!currentSettings().voice) return;
  await Promise.all(speechParts(text).filter(part => part.kind === 'text').map(async part => {
    try {
      const recording = await findRecording(part.value);
      if (recording) await resolveRecordingUrl(recording.url);
    } catch {
      // Playback owns reporting/fallback; preparation must not poison a retry.
    }
  }));
}

function utter(text: string, onEnd: () => void, onUnavailable?: () => void) {
  const clean = text.replace(/[，。！？、；：「」『』（）]/g, ' ').trim();
  if (!clean) { onEnd(); return; }
  if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') { onUnavailable?.(); onEnd(); return; }
  const v = pickVoice();
  // 沒有台灣國語聲線就不念：不要退回粵語／普通話聲線（qa-playbook #108，看板 #542）。
  // 首頁已有「這台裝置還沒有台灣國語聲音」提示（hasTaiwanVoice），這裡靜默就是無錄音狀態。
  if (!v) { onUnavailable?.(); onEnd(); return; }
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = 'zh-TW';
  u.rate = SPEED_RATE[currentSettings().speed];
  u.voice = v;
  let finished = false;
  const done = (failed: boolean) => {
    if (finished) return;
    finished = true;
    if (failed) onUnavailable?.();
    onEnd();
  };
  u.onend = () => done(false);
  u.onerror = () => done(true);
  window.speechSynthesis.speak(u);
}

function playParts(
  parts: Part[],
  voiceOverride?: (text: string) => string | undefined,
  onUnavailable?: () => void,
) {
  if (!currentSettings().voice) return;
  stopSaying();
  const id = playbackId;
  const active = () => playbackId === id && currentSettings().voice;
  let i = 0;
  const next = () => {
    if (!active()) return;
    const part = parts[i++];
    if (!part) return;
    const mediaFailure = (error: unknown) => {
      if (!active()) return;
      console.error(error);
      onUnavailable?.();
      next();
    };
    if (part.kind === 'clip') {
      try {
        const url = mediaUrl(part.value);
        playFile(url, 1, active, next, isSharedRecording(url)
          ? () => mediaFailure(new Error(`Shared recording unavailable: ${url}`)) : next);
      } catch (error) { mediaFailure(error); }
      return;
    }
    const fallback = () => { if (active()) utter(part.value, next, () => { if (active()) onUnavailable?.(); }); };
    const override = i === 1 ? voiceOverride?.(part.value) : undefined;
    const playRecording = (recording: { url: string; key: string } | null, onFail: () => void) => {
      if (!active()) return;
      const failed = recording && isSharedRecording(recording.url)
        ? () => mediaFailure(new Error(`Shared recording unavailable: ${recording.url}`))
        : onFail;
      if (!recording) { failed(); return; }
      // A playback error belongs to this attempt. An explicit later tap
      // may succeed after the browser or network recovers.
      playFile(recording.url, SPEED_RATE[currentSettings().speed] / SPEED_RATE.mid, active, next, failed);
    };
    if (override) {
      // 舊版圓圓失敗會退回 Vivian；共用媒體缺檔則交給上面的預覽錯誤處理。
      playRecording({ url: override, key: override }, () => {
        void findRecording(part.value).then((recording) => playRecording(recording, fallback), sharedMediaEnabled ? mediaFailure : fallback);
      });
    } else {
      void findRecording(part.value).then((recording) => playRecording(recording, fallback), sharedMediaEnabled ? mediaFailure : fallback);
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
    // A pending response (including its body) must not permanently poison
    // replay. Bound the download, not the duration of the recording itself.
    const controller = new AbortController();
    let timeout: ReturnType<typeof setTimeout>;
    const deadline = new Promise<never>((_, reject) => {
      timeout = setTimeout(() => {
        reject(new Error('recording download timed out'));
        controller.abort();
      }, 15_000);
    });
    const download = fetch(url, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(`recording ${res.status}`);
        return (await res.text()).trim();
      });
    promise = Promise.race([download, deadline])
      .then((content) => {
        const binary = atob(content);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
        return URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
      })
      .catch((error) => {
        if (decodedRecordings.get(url) === promise) decodedRecordings.delete(url);
        throw error;
      })
      .finally(() => clearTimeout(timeout));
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
  const request = resolveRecordingUrl(url);
  void request.then((resolved) => {
    if (!active() || finished) return;
    // A successful base64 conversion is not proof that the browser can play
    // these bytes. Invalidate only this failed cached blob, on a decode error,
    // and let a subsequent explicit tap fetch the recording again.
    const invalidRecording = () => {
      if (decodedRecordings.get(url) === request) {
        decodedRecordings.delete(url);
        URL.revokeObjectURL(resolved);
      }
      fallback();
    };
    audio.onended = () => settle(next);
    audio.onerror = () => settle(audio.error?.code === 3 || audio.error?.code === 4
      ? invalidRecording : fallback);
    audio.volume = 1;
    audio.src = resolved;
    audio.playbackRate = rate;
    audio.preservesPitch = true;
    void audio.play().catch((error: unknown) => {
      // A gesture restriction is not a missing file. Replay remains available.
      settle(error instanceof DOMException && error.name === 'NotAllowedError' ? undefined
        : error instanceof DOMException && error.name === 'NotSupportedError' ? invalidRecording : fallback);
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
  return mediaUrl(`voice/companions/yuanyuan/${line.file}?v=107`);
}

export function sayCompanionLine(line: CompanionLine, detail?: string): void {
  if (!currentSettings().voice || !line.file) return;   // 還沒錄的句子不出聲，也不用裝置聲音代念
  let url: string;
  try { url = companionLineUrl(line); }
  catch (error) { console.error(error); return; }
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
  // The first trusted gesture may arrive while an automatic recording is
  // pending or playing. Its handlers own the reusable audio element: replacing
  // src with the silent warmup would interrupt it (or trigger TTS fallback).
  // Defer warming until an idle gesture; explicit replay keeps its own path.
  if (audioElement?.onended || audioElement?.onerror) return;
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
