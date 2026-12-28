import { mediaUrl, sharedMediaEnabled, loadRecordingMedia, productionSharedMedia } from '../media/shared-media';
// Load only the common catalog and the active lesson's deduplicated recordings.
type VoiceIndex = { version: string; files: Record<string, string>; warm: string[] };
type Recording = { url: string; key: string };
const indexes = new Map<string, Promise<VoiceIndex | null>>();
const warmed = new Set<string>();
const queued: { scope: string; url: string }[] = [];
let activeScope = 'common';
let inFlight = 0;
const base = `${import.meta.env.BASE_URL}voice/`;
declare const __SHARED_VOICE_SCOPES__: string[];
const sharedVoiceScopes = sharedMediaEnabled ? new Set(__SHARED_VOICE_SCOPES__) : undefined;

function parseSharedVoiceIndex(input: unknown, scope: string): VoiceIndex {
  const data = input as VoiceIndex;
  if (!data || typeof data !== 'object' || Array.isArray(data)
      || typeof data.version !== 'string' || !data.version.trim()
      || !data.files || typeof data.files !== 'object' || Array.isArray(data.files)
      || !Array.isArray(data.warm)
      || (scope === 'common' && (!Object.keys(data.files).length || !data.warm.length))) {
    throw new Error(`Invalid versioned voice index: ${scope}`);
  }
  for (const path of [...Object.values(data.files), ...data.warm]) {
    if (typeof path !== 'string' ||
        !/^(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*\.mp3(?:\.b64)?$/.test(path)) {
      throw new Error(`Invalid versioned voice index path: ${scope}`);
    }
  }
  return data;
}

function recordingPaths(index: VoiceIndex) {
  return [...new Set([...Object.values(index.files), ...index.warm])].map(path => `voice/${path}`);
}

export function validateSharedVoiceIndex(input: unknown, scope: string): VoiceIndex {
  const index = parseSharedVoiceIndex(input, scope);
  for (const path of recordingPaths(index)) mediaUrl(path);
  return index;
}

function logWarmError(error: unknown) {
  if (sharedMediaEnabled) console.error(error);
}


function index(scope: string): Promise<VoiceIndex | null> {
  let promise = indexes.get(scope);
  if (!promise) {
    if (sharedVoiceScopes && !sharedVoiceScopes.has(scope)) return Promise.resolve(null);
    const indexUrl = `${base}${scope}/index.json`;
    // A stuck HTTP response or JSON body is not a usable cached index.
    // Bound each scope independently; retain the existing shared/legacy policy.
    const controller = new AbortController();
    let timeout: ReturnType<typeof setTimeout>;
    const deadline = new Promise<never>((_, reject) => {
      timeout = setTimeout(() => {
        reject(new Error(`Voice index download timed out: ${scope}`));
        controller.abort();
      }, 15_000);
    });
    const download = fetch(indexUrl, { signal: controller.signal, ...(sharedMediaEnabled ? { redirect: 'error' as const } : {}) })
      .then(async res => {
        if (!res.ok) {
          if (sharedMediaEnabled) throw new Error(`Versioned voice index HTTP ${res.status}: ${scope}`);
          return null;
        }
        return await res.json();
      });
    promise = Promise.race([download, deadline])
      .then(data => sharedMediaEnabled
        ? productionSharedMedia ? parseSharedVoiceIndex(data, scope) : validateSharedVoiceIndex(data, scope)
        : data as VoiceIndex | null)
      .catch(error => { if (sharedMediaEnabled) throw error; return null; })
      .finally(() => clearTimeout(timeout));
    indexes.set(scope, promise);
    void promise.then(value => { if (!value && indexes.get(scope) === promise) indexes.delete(scope); }, () => {
      if (indexes.get(scope) === promise) indexes.delete(scope);
    });
  }
  return promise;
}
function url(file: string, version: string) {
  return mediaUrl(`voice/${file}?v=${version}`);
}
async function warmDownload(url: string) {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('Recording warm-up timed out'));
      controller.abort();
    }, 15_000);
  });
  try {
    const download = fetch(url, { priority: 'low', signal: controller.signal } as RequestInit)
      .then(async res => {
        if (!res.ok) throw new Error(`Recording warm-up HTTP ${res.status}`);
        await res.arrayBuffer();
      });
    await Promise.race([download, deadline]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
function drain() {
  while (inFlight < 4 && queued.length) {
    const job = queued.shift()!;
    if (job.scope !== 'common' && job.scope !== activeScope) { warmed.delete(job.url); continue; }
    inFlight++;
    void warmDownload(job.url)
      .catch(error => { warmed.delete(job.url); logWarmError(error); })
      .finally(() => { inFlight--; drain(); });
  }
}
function warm(scope: string, urls: string[]) {
  for (const value of urls) {
    if (!warmed.has(value)) { warmed.add(value); queued.push({ scope, url: value }); }
  }
  drain();
}
export function preloadVoice(scope: string | null) {
  activeScope = scope ?? 'common';
  // Production home does not compete with the first usable lesson card for
  // bandwidth. The first explicit play still loads its exact indexed recording.
  if (productionSharedMedia && scope === null) return;
  const selected = activeScope;
  void index(selected).then(async data => {
    if (data && (selected === 'common' || selected === activeScope)) {
      if (productionSharedMedia) await loadRecordingMedia(data.warm.map(file => `voice/${file}`));
      if (selected === 'common' || selected === activeScope) warm(selected, data.warm.map(file => url(file, data.version)));
    }
  }).catch(logWarmError);
}
function routeScope() {
  // 看板 #210：scope 由 lessonId 推導，認 legacy（k1-00）與新格式（nani-g1-a-l00）
  return /^#\/?lesson\/(k1b?-\d\d|(?:kangxuan|nani|hanlin)-g[1-6]-[ab]-l\d\d)(?:\/|$)/.exec(location.hash)?.[1] ?? 'common';
}
// 同一句話，例句寫「…竹筍湯。」、測驗寫「…竹筍湯」：句尾標點不同也是同一段錄音。
// 以前要一字不差才找得到，945 句明明有老師錄音卻用裝置的聲音念（2026-12-25）。
export function recordingTexts(text: string): string[] {
  const bare = text.replace(/[。！？]+$/u, '');
  return bare ? [...new Set([text, bare, `${bare}。`, `${bare}！`, `${bare}？`])] : [text];
}
async function lookupRecording(text: string, scopeOverride?: string):
  Promise<{ file: string | null; version: string | null; indexesLoaded: boolean }> {
  // 總複習（#/exam-review）跨課出題，路由推不出課別：呼叫端帶該字所屬課，
  // 不然只查 common、字音全落裝置 TTS（看板 #1022，「的」「啊」被 TTS 念）。
  const scope = scopeOverride ?? routeScope();
  const [common, lesson] = await Promise.all([index('common'), scope === 'common' ? null : index(scope)]);
  const has = (data: VoiceIndex | null, key: string) => Boolean(data && Object.prototype.hasOwnProperty.call(data.files, key));
  const match = recordingTexts(text).flatMap(key => [lesson, common].filter(data => has(data, key)).map(data => ({ data: data!, key })))[0];
  // 索引都載到了才算「確定沒有錄音」；索引載不到是不知道，不能當缺錄音。
  const indexesLoaded = common !== null && (scope === 'common' || lesson !== null);
  if (!match) return { file: null, version: null, indexesLoaded };
  const { data: selected, key } = match;
  // 不在這裡算 url：production 共用媒體要先 loadRecordingMedia 載入對照表，
  // 先算 mediaUrl 會因對照表還沒載到而 throw（idle recording recovery 測試守這條）。
  return { file: selected.files[key], version: selected.version, indexesLoaded };
}
export async function findRecording(text: string, scopeOverride?: string): Promise<Recording | null> {
  const { file, version } = await lookupRecording(text, scopeOverride);
  if (!file || !version) return null;
  if (productionSharedMedia) await loadRecordingMedia([`voice/${file}`]);
  return { url: url(file, version), key: file };
}
// 看板 #1060：選錯語音要分「確定沒錄音」與「索引載不到不知道」——
// 前者不念「這個是」直接念重試詞，後者照舊退裝置 TTS 鼓勵，不靜默。
export type RecordingLookup = 'found' | 'missing' | 'unavailable';
export async function recordingLookup(text: string, scopeOverride?: string): Promise<RecordingLookup> {
  const { file, indexesLoaded } = await lookupRecording(text, scopeOverride);
  if (file) return 'found';
  return indexesLoaded ? 'missing' : 'unavailable';
}
// 看板 #1060（Mac 04:10）：多音字照「字＋畫面注音」找錄音，候選 key 逐一查，
// 回傳實際找到的 key 供中段播放；候選全無且索引都載到＝確定缺錄音（missing），
// 不可退回只看字（裸字 key 可能是別的讀音）。
export async function recordingLookupAny(texts: string[]):
  Promise<{ lookup: RecordingLookup; text?: string }> {
  let unavailable = false;
  for (const text of texts) {
    const { file, indexesLoaded } = await lookupRecording(text);
    if (file) return { lookup: 'found', text };
    if (!indexesLoaded) unavailable = true;
  }
  return { lookup: unavailable ? 'unavailable' : 'missing' };
}
export async function preloadNextVoice(text: string) {
  const scope = routeScope();
  try {
    const recording = await findRecording(text);
    if (recording && scope === activeScope) warm(scope, [recording.url]);
  } catch (error) { logWarmError(error); }
}
/** 照順序找第一句有錄音的先抓下來；都沒有就不抓（看板 #1060 選錯字的單字）。 */
export async function preloadFirstVoice(texts: readonly string[]) {
  const scope = routeScope();
  try {
    for (const text of texts) {
      const recording = await findRecording(text);
      if (!recording) continue;
      if (scope === activeScope) warm(scope, [recording.url]);
      return;
    }
  } catch (error) { logWarmError(error); }
}
export async function hasVivianVoice() {
  try {
    const common = await index('common');
    return Boolean(common?.warm.length);
  } catch (error) { logWarmError(error); return false; }
}
