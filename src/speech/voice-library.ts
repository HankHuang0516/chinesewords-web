import { mediaUrl, sharedMediaEnabled } from '../media/shared-media';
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

export function validateSharedVoiceIndex(input: unknown, scope: string): VoiceIndex {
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
    mediaUrl(`voice/${path}`);
  }
  return data;
}

function logWarmError(error: unknown) {
  if (sharedMediaEnabled) console.error(error);
}


function index(scope: string): Promise<VoiceIndex | null> {
  let promise = indexes.get(scope);
  if (!promise) {
    if (sharedVoiceScopes && !sharedVoiceScopes.has(scope)) return Promise.resolve(null);
    const indexUrl = `${base}${scope}/index.json`;
    promise = sharedMediaEnabled
      ? fetch(indexUrl, {redirect:'error'}).then(async res => {
          if (!res.ok) throw new Error(`Versioned voice index HTTP ${res.status}: ${scope}`);
          return validateSharedVoiceIndex(await res.json(), scope);
        })
      : fetch(indexUrl).then(async res => res.ok ? await res.json() as VoiceIndex : null).catch(() => null);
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
function drain() {
  while (inFlight < 4 && queued.length) {
    const job = queued.shift()!;
    if (job.scope !== 'common' && job.scope !== activeScope) { warmed.delete(job.url); continue; }
    inFlight++;
    void fetch(job.url, { priority: 'low' } as RequestInit)
      .then(async res => {
        if (!res.ok) {
          warmed.delete(job.url);
          if (sharedMediaEnabled) throw new Error(`Shared recording warm-up HTTP ${res.status}: ${job.url}`);
        } else await res.arrayBuffer();
      }).catch(error => { warmed.delete(job.url); logWarmError(error); })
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
  const selected = activeScope;
  void index(selected).then(data => {
    if (data && (selected === 'common' || selected === activeScope)) {
      warm(selected, data.warm.map(file => url(file, data.version)));
    }
  }).catch(logWarmError);
}
function routeScope() {
  // 看板 #210：scope 由 lessonId 推導，認 legacy（k1-00）與新格式（nani-g1-a-l00）
  return /^#\/?lesson\/(k1b?-\d\d|(?:kangxuan|nani|hanlin)-g[1-6]-[ab]-l\d\d)(?:\/|$)/.exec(location.hash)?.[1] ?? 'common';
}
export async function findRecording(text: string): Promise<Recording | null> {
  const scope = routeScope();
  const [common, lesson] = await Promise.all([index('common'), scope === 'common' ? null : index(scope)]);
  const lookup = (data: VoiceIndex | null) => data && Object.prototype.hasOwnProperty.call(data.files, text)
    ? { url: url(data.files[text], data.version), key: data.files[text] } : null;
  return lookup(lesson) ?? lookup(common);
}
export async function preloadNextVoice(text: string) {
  const scope = routeScope();
  try {
    const recording = await findRecording(text);
    if (recording && scope === activeScope) warm(scope, [recording.url]);
  } catch (error) { logWarmError(error); }
}
export async function hasVivianVoice() {
  try {
    const common = await index('common');
    return Boolean(common?.warm.length);
  } catch (error) { logWarmError(error); return false; }
}
