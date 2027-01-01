import { isSharedRecording, mediaUrl, sharedMediaEnabled } from '../media/shared-media';
// Web Speech API：優先台灣國語聲音；速度照設定（預設 0.8）；新的念之前先停舊的。
import { SPEED_RATE, VOICE_VOLUME, currentSettings } from '../settings/settings';
import type { FeedbackKind } from './feedback-manifest';
import { companionLine, createCompanionFeedbackRotation, type CompanionRole } from './companions';
import { findRecording, recordingLookupAny, type RecordingLookup } from './voice-library';
import { wrongCardRecordingTexts, type WrongCardTarget } from './wrong-cards';
import { dictationPromptVariants } from '../dictation/prompt';
import { BLANK_MARK } from './quiz-bank-speech';
import { ROTATE_NOTICE, phoneSideways } from '../support/phone-sideways';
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
    voices.find((v) => v.lang.startsWith('zh') && !/HK|Cantonese|粵/i.test(v.lang+v.name)) ??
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
export { BLANK_MARK };
let speechGap: ReturnType<typeof setTimeout> | undefined;

const CLIP = /\[\[([^\]]+)\]\]/;

let audioElement: HTMLAudioElement | null = null;
let volumeContext: AudioContext | undefined;
let recordingGain: GainNode | undefined;

// iOS can ignore an HTML media element's volume. Use a local gain node
// when an AudioContext has been unlocked by the same trusted gesture.
function prepareRecordingGain(audio: HTMLAudioElement): void {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!ios || typeof AudioContext === 'undefined') return;
  try {
    const context = volumeContext ??= new AudioContext();
    if (recordingGain && context.state === 'running') return;
    void context.resume().then(() => {
      if (recordingGain || context.state !== 'running') return;
      const gain = context.createGain();
      gain.gain.value = VOICE_VOLUME[currentSettings().volume];
      gain.connect(context.destination);
      context.createMediaElementSource(audio).connect(gain);
      recordingGain = gain;
      audio.volume = 1;
    }).catch(() => { /* Keep normal media playback if the graph cannot unlock. */ });
  } catch { /* Keep normal media playback if Web Audio is unavailable. */ }
}
let playbackId = 0;
let saying = false;
/** 老師（或角色）正在說話，或正要開始說 */
export function isSaying(): boolean { return saying && currentSettings().voice; }
const nextCompanionFeedback = createCompanionFeedbackRotation();

type Part = { kind: 'text' | 'clip' | 'pause' | 'cloze'; value: string; fallbackText?: string; scope?: string; pieces?: Part[]; noFallback?: boolean; ttsOnly?: boolean };
const textPart = (value: string, scope?: string, noFallback = false, ttsOnly = false): Part => ({ kind: 'text', value, scope, noFallback, ttsOnly });

/** Vivian first; education-ministry clips and deliberate pauses keep their sequence. */
export type SayProgress = (progress: number, durationSec?: number) => void;
export function say(line: string, onDone?: () => void, onProgress?: SayProgress, onBlocked?: () => void): void {
  // 題庫挑戰的空格寫成 □，跟小測驗的空格同一種念法；不換的話裝置語音會把 □ 念成別的東西。
  const text = line.split(BLANK_MARK).join(SPOKEN_PAUSE);
  const parts: Part[] = text.split(/(\u0000|\[\[[^\]]+\]\])/).filter(part => part.trim()).map(part => {
    const clip = CLIP.exec(part)?.[1];
    // 還沒有整句挖空錄音的題目：空格一樣播一聲「叮」（common 的 □），載不到才停一下。
    return part === SPOKEN_PAUSE ? { kind: 'cloze', value: BLANK_MARK, pieces: [{ kind: 'pause', value: '' }] } :
      clip ? { kind: 'clip', value: clip } : textPart(part);
  });
  // 看板 #1029：挖空的題目先找整句錄音；這一題沒有，才照舊把前後兩段分開念。
  playParts(text.includes(SPOKEN_PAUSE)
    ? [{ kind: 'cloze', value: text.split(SPOKEN_PAUSE).join(BLANK_MARK), pieces: parts }] : parts, onDone, undefined, onProgress, onBlocked);
}

// 看板 #1060（Mac 21:33）：TTS watchdog 秒數照字數算，長句不能 3.5 秒就當念完、
// 後段疊上去；短句維持 3.5 秒下限，onend 不觸發時仍能往下走不卡住。
export function utterWatchdogMs(text: string, rate: number): number {
  const chars = text.replace(/[，。！？、；：「」『』（）\s]/g, '').length;
  return Math.max(3500, Math.ceil((chars * 700) / rate));
}

/** 至少有一個字、注音或數字才值得念；只有標點（「。」「……」「——」）一律不出聲。 */
export function isSpeakable(text: string): boolean {
  return /[\p{L}\p{N}]/u.test(text);
}

function utter(text: string, onEnd: () => void, onProgress?: SayProgress) {
  const clean = text.replace(/[，。！？、；：「」『』（）]/g, ' ').trim();
  if (!clean || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') { onEnd(); return; }
  const u = new SpeechSynthesisUtterance(clean);
  u.lang = 'zh-TW';
  u.rate = SPEED_RATE[currentSettings().speed];
  u.volume = VOICE_VOLUME[currentSettings().volume];
  const v = pickVoice();
  if (!v) { onEnd(); return; } u.voice = v;
  let finished = false;
  const done = () => { if (!finished) { finished = true; onEnd(); } };
  // 看板 #1060：裝置 TTS onend 不觸發時不能卡住後段；秒數照字數算（見 utterWatchdogMs）。
  setTimeout(done, utterWatchdogMs(clean, u.rate));
  u.onend = done;
  u.onerror = done;
  // 看板 #1019：TTS 沒有錄音時間軸，用念到的字位當進度。
  u.onboundary = (e) => { if (clean.length) onProgress?.(Math.min(1, e.charIndex / clean.length)); };
  window.speechSynthesis.speak(u);
}

function playParts(parts: Part[], onDone?: () => void, voiceOverride?: (text: string) => string | undefined, onProgress?: SayProgress, onBlocked?: () => void) {
  // 看板 #1515：聲音關著不會播，也要回呼完成，呼叫端才不會一直等（故事完成畫面）。
  if (!currentSettings().voice) { onDone?.(); return; }
  // 手機橫放時畫面被提示蓋住，只念「請把手機轉直」，課文和題目不要蓋過去。
  if (phoneSideways() && parts[0]?.value !== ROTATE_NOTICE) return;
  stopSaying();
  saying = true;
  const id = playbackId;
  const active = () => playbackId === id && currentSettings().voice;
  let i = 0;
  const next = () => {
    if (!active()) return;
    const part = parts[i++];
    if (!part) { saying = false; onDone?.(); return; }
    if (part.kind === 'pause') { speechGap = setTimeout(next, 300); return; }
    const mediaFailure = (error: unknown) => {
      if (!active()) return;
      console.error(error);
      next();
    };
    if (part.kind === 'clip') {
      // clip 與錄音段同吃語速設定（#176：白紙提示原固定全速，與後接字音不一致）；
      // 載入失敗退回念提示文字（zh-TW TTS，無國語聲音不播），不靜默跳過。
      const clipFallback = part.fallbackText
        ? () => { if (active()) utter(part.fallbackText as string, next, onProgress); }
        : next;
      try {
        const url = mediaUrl(part.value);
        playFile(url, SPEED_RATE[currentSettings().speed] / SPEED_RATE.mid, active, next, onProgress,
          isSharedRecording(url) ? () => mediaFailure(new Error(`Shared recording unavailable: ${url}`)) : clipFallback, onBlocked);
      } catch (error) { mediaFailure(error); }
      return;
    }
    if (part.kind === 'text' && !isSpeakable(part.value)) { next(); return; }
    const fallback = () => { if (!active()) return; if (part.noFallback) next(); else utter(part.value, next, onProgress); };
    // 看板 #1060 退回：索引載不到（unavailable）已確定查不到錄音，
    // 直接退裝置 TTS，不再走 findRecording——production 索引 404 會
    // reject，舊路徑走 mediaFailure 只跳段，三段全靜默。
    if (part.ttsOnly) { utter(part.value, next, onProgress); return; }
    const override = i === 1 ? voiceOverride?.(part.value) : undefined;
    const playRecording = (recording: { url: string; key: string } | null, onFail: () => void) => {
      if (!active()) return;
      const failed = recording && isSharedRecording(recording.url)
        ? () => mediaFailure(new Error(`Shared recording unavailable: ${recording.url}`)) : onFail;
      if (!recording) { failed(); return; }
      // A transient media failure only affects this attempt; explicit replay can recover.
      playFile(recording.url, SPEED_RATE[currentSettings().speed] / SPEED_RATE.mid, active, next, onProgress, failed, onBlocked);
    };
    if (part.kind === 'cloze') {
      const pieces = () => { if (active()) { parts.splice(i, 0, ...(part.pieces ?? [])); next(); } };
      void findRecording(part.value, part.scope).then(
        recording => recording ? playRecording(recording, pieces) : pieces(), sharedMediaEnabled ? mediaFailure : pieces);
      return;
    }
    if (override) {
      // 角色錄音失敗：先退回 Vivian 查表，再退回瀏覽器朗讀。
      playRecording({ url: override, key: override }, () => {
        void findRecording(part.value, part.scope).then(recording => playRecording(recording, fallback), sharedMediaEnabled ? mediaFailure : fallback);
      });
    } else {
      void findRecording(part.value, part.scope).then(recording => playRecording(recording, fallback), sharedMediaEnabled ? mediaFailure : fallback);
    }
  };
  next();
}

const decodedRecordings = new Map<string, Promise<string>>();

/** .mp3.b64 是單行 base64 文字檔（connector 推不了二進位）；解碼成 blob URL 播放並快取。 */
export function isEncodedRecording(url: string): boolean {
  // 語音索引的網址會帶 ?v=版本，只看路徑結尾會漏判，整段 base64 文字被當成音檔播放而失敗。
  return /\.mp3\.b64(?:[?#]|$)/.test(url);
}

function resolveRecordingUrl(url: string): Promise<string> {
  if (!isEncodedRecording(url)) return Promise.resolve(url);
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

// 看板 #1060 Dot 退回：MP3 已觸發 play 但媒體載入卡住、無 ended/error 時，
// 序列不能停在中段（只念「這個是」＋中段嘗試、重試詞不播）。
// 以「播放進度停滯」判卡住：currentTime 持續前進的正常長音檔永不截斷；
// 連續 4 秒無進度（含 .b64 解碼 fetch 卡住、metadata 未到）才跳下一段。
export const MEDIA_STALL_MS = 4000;

function playFile(url: string, rate: number, active: () => boolean, next: () => void, onProgress: SayProgress | undefined, fallback: () => void, onBlocked?: () => void) {
  if (typeof Audio === 'undefined') { fallback(); return; }
  const audio = audioElement ??= new Audio();
  let finished = false;
  let stallTimer: ReturnType<typeof setInterval> | undefined;
  const settle = (action?: () => void) => {
    if (!active() || finished) return;
    finished = true;
    clearInterval(stallTimer);
    audio.onended = null;
    audio.onerror = null;
    audio.ontimeupdate = null;
    action?.();
  };
  let lastTime = -1;
  let lastAdvanceAt = Date.now();
  stallTimer = setInterval(() => {
    if (!active() || finished) { clearInterval(stallTimer); return; }
    if (audio.currentTime !== lastTime) {
      lastTime = audio.currentTime;
      lastAdvanceAt = Date.now();
    } else if (Date.now() - lastAdvanceAt >= MEDIA_STALL_MS) {
      // 停滯限時恢復：停掉卡住的媒體，往下播下一段（選錯三段即重試詞）。
      try { audio.pause(); } catch { /* 已停 */ }
      settle(next);
    }
  }, 500);
  const request = resolveRecordingUrl(url);
  void request.then(resolved => {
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
    // 看板 #1019：錄音進度給故事書自動換段用。
    audio.ontimeupdate = () => {
      if (active() && audio.duration > 0) onProgress?.(Math.min(1, audio.currentTime / audio.duration), audio.duration / rate);
    };
    const volume = VOICE_VOLUME[currentSettings().volume];
    if (recordingGain) recordingGain.gain.value = volume;
    audio.volume = recordingGain ? 1 : volume;
    audio.src = resolved;
    audio.playbackRate = rate;
    audio.preservesPitch = true;
    void audio.play().catch((error: unknown) => {
      // A gesture restriction is not a missing file. Replay remains available.
      settle(error instanceof DOMException && error.name === 'NotAllowedError' ? () => { saying = false; onBlocked?.(); }
        : error instanceof DOMException && error.name === 'NotSupportedError' ? invalidRecording : fallback);
    });
  }, () => settle(fallback));
}

export function stopSaying(): void {
  playbackId++;
  saying = false;
  clearTimeout(speechGap);
  speechGap = undefined;
  if (audioElement) {
    audioElement.onerror = null;
    audioElement.onended = null;
    audioElement.ontimeupdate = null;
    audioElement.pause();
    audioElement.currentTime = 0;
  }
  window.speechSynthesis?.cancel();
}

// 回饋由陪伴角色用自己的固定聲音念（國小 4 位輪替）；
// detail 句維持 Vivian，作為分開、可取消的第二段播放。
// 看板 #118：點角色播該角色固定聲音（#54 音檔 .mp3.b64，?v=118 解碼播放）。
function tryVoiceUrl(path: string): string | undefined {
  try { return mediaUrl(path); }
  catch (error) { console.error(error); return undefined; }
}
export function sayCompanion(role: CompanionRole, category: number): void {
  if (!currentSettings().voice) return;
  const line = companionLine(role, category);
  const url = tryVoiceUrl(`voice/${line.file}?v=118`);
  if (!url) return;
  playParts([textPart(line.text)], undefined, () => url);
}

export function sayFeedback(kind: FeedbackKind, detail?: string): void {
  if (!currentSettings().voice) return;
  const line = nextCompanionFeedback(kind);
  const url = tryVoiceUrl(`voice/${line.file}`);
  if (!url) return;
  playParts(detail ? [textPart(line.text), textPart(detail)] : [textPart(line.text)],
    undefined, () => url);
}

// 白紙默寫語音提示（看板 #113）：同人隨機版前綴音檔 + 該字既有讀音。
// 尊重靜音/音量設定（playParts 內檢查）；自動播放被擋時靜默停下，
// 畫面重聽按鈕可再點，不卡流程。
// 看板 #998：測驗放錯卡邊念邊移回。國小三段：「這個是」＋字卡錄音（say）＋重試詞輪流三句。
// 前後段錄音由 Mac 放 common 索引（索引字即下列文字）；中段用現有字卡錄音。
const WRONG_RETRY_LINES = ['再試試看', '沒關係，再試一次', '加油，再想一想'];
let wrongRetryIndex = 0;
// 看板 #1060（Mac 定案）：字卡有錄音才念三段「這個是＋字卡錄音＋重試詞」；
// 確定沒有單字錄音（拼句／拼詞／小測驗選到非本課字）就不念「這個是」，
// 直接念重試詞，不留話沒講完的感覺，也不用裝置 TTS 冒充老師錄音。
// 索引載不到（不知道有沒有錄音）照舊三段退裝置 TTS 鼓勵，不靜默
// （e2e learning-feedback「沒有錄音檔時連續拖錯也會輪流鼓勵」守這條）。
export function wrongCardParts(charSay: string, retry: string, lookup: RecordingLookup): Part[] {
  if (lookup === 'missing') return [textPart(retry, undefined, true)];
  const noFallback = lookup === 'found';
  const ttsOnly = lookup === 'unavailable';
  return [
    textPart('這個是', undefined, noFallback, ttsOnly),
    { kind: 'pause', value: '' },
    textPart(charSay, undefined, noFallback, ttsOnly),
    { kind: 'pause', value: '' },
    textPart(retry, undefined, noFallback, ttsOnly),
  ];
}
export { wrongCardRecordingTexts, type WrongCardTarget };
export function sayWrongCard(target: string | WrongCardTarget): void {
  if (!currentSettings().voice) return;
  const t: WrongCardTarget = typeof target === 'string' ? { char: target, say: target } : target;
  const retry = WRONG_RETRY_LINES[wrongRetryIndex++ % WRONG_RETRY_LINES.length];
  // 索引載不到退 TTS 時念的字：同讀音 say 或單字本身，不念不同讀音的 say。
  const ttsText = t.say && (!t.zhuyin || t.sayZhuyin === t.zhuyin) ? t.say : t.char;
  // 先查字卡錄音在不在再開口。每次新錯答立即取消舊序列並建立獨立
  // 查詢票（Dot 複審 QuizBank 連續選錯競態）：只讀 playbackId 不推進，
  // 先查的先回來會播舊錯答、第二次被丟棄。查詢期間再拿卡／選對／
  // 離開的 stopSaying 同樣推進 playbackId，舊查詢回來不再出聲。
  stopSaying();
  const startedAt = playbackId;
  const play = (lookup: RecordingLookup, foundText?: string) => {
    if (playbackId !== startedAt) return;
    playParts(wrongCardParts(lookup === 'found' && foundText ? foundText : ttsText, retry, lookup));
  };
  void recordingLookupAny(wrongCardRecordingTexts(t)).then(
    ({ lookup, text }) => play(lookup, text),
    (error) => { console.error(error); play('unavailable'); },
  );
}

/** #1028 再聽一次只念該字，不重念前導。 */
export function sayDictationChar(charSay: string, scope?: string): void {
  if (!currentSettings().voice) return;
  playParts([textPart(charSay, scope)]);
}

export function sayDictationPrompt(variantFile: string, charSay: string, scope?: string): void {
  if (!currentSettings().voice) return;
  const variantText = dictationPromptVariants.find(v => v.file === variantFile)?.text;
  playParts([
    { kind: 'clip', value: variantFile, fallbackText: variantText },
    { kind: 'pause', value: '' },
    // 總複習跨課：帶該字所屬課查錄音，不帶就只查 common 落裝置 TTS（#1022）。
    textPart(charSay, scope),
  ]);
}

let warmed = false;
const SILENT_AUDIO = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';

/** Call inside a trusted gesture. An engine that still blocks audio keeps the replay button. */
export function unlockSpeech(): void {
  if (!currentSettings().voice) return;
  if (typeof Audio !== 'undefined') prepareRecordingGain(audioElement ??= new Audio());
  if (warmed) return;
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
