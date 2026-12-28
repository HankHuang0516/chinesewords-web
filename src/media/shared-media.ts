const base = import.meta.env.BASE_URL;
export const productionSharedMedia = import.meta.env.VITE_CW_SHARED_MEDIA === 'production';
const production = productionSharedMedia;
export const sharedMediaEnabled = production || import.meta.env.VITE_CW_SHARED_MEDIA === '1';
const appMedia = '/AiHankApps/chinesewords/media/';
let entries: Map<string, string> | undefined;

function eligibleSuffix(path: string): string | undefined {
  if (!/^(art|voice)\/(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(path)) return;
  if (path.startsWith('art/') && path.endsWith('.webp')) return '.webp';
  if (path.startsWith('voice/') && path.endsWith('.mp3.b64')) return '.mp3.b64';
  if (path.startsWith('voice/') && path.endsWith('.mp3')) return '.mp3';
}

const scopePattern = /^[a-z0-9][a-z0-9_-]{0,63}$/;
const lessonPattern = /^(?:k1b?-\d\d|(?:kangxuan|nani|hanlin)-g[1-6]-[ab]-l\d\d)$/;
let shards = new Set<string>();
const pending = new Map<string, Promise<void>>();

const wordScope = (rest: string[]) => rest.length === 1 && /^[a-z0-9]{2,}\.webp$/.test(rest[0]) ? `word-${rest[0][1]}` : undefined;

function mediaScope(path: string): string | undefined {
  const [kind, folder, ...rest] = path.split('/');
  if (!rest.length || !scopePattern.test(folder)) return;
  if (kind === 'art' && lessonPattern.test(folder) && rest.join('/') !== 'cover.webp') return folder;
  // 拼詞圖（art/word/<詞 hash>，會到三千多張）照 hash 第二個字分小包，用到才載；放在開頁清單會超過 256 KiB
  if (kind === 'art' && folder === 'word') return wordScope(rest);
  if (kind === 'voice' && folder !== 'companions' && folder !== 'dictation') return folder;
}

// Bound both response headers and body; retry only an actual transfer timeout.
class SharedMediaTimeout extends Error {}
async function readMap(filename: string) {
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        reject(new SharedMediaTimeout(`Shared media download timed out: ${filename}`));
        controller.abort();
      }, 15_000);
    });
    try {
      const download = fetch(`${base}${filename}`, { redirect: 'error', signal: controller.signal })
        .then(async response => {
          if (!response.ok) throw new Error(`Shared media map HTTP ${response.status}: ${filename}`);
          return await response.json();
        });
      return await Promise.race([download, deadline]);
    } catch (error) {
      if (!(error instanceof SharedMediaTimeout) || attempt >= 1) throw error;
    } finally {
      clearTimeout(timer!);
    }
  }
}


function validateEntries(value: unknown, scope?: string): Map<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !Object.keys(value).length) {
    throw new Error('Invalid shared media map entries');
  }
  const validated = new Map<string, string>();
  const lowerPaths = new Set<string>();
  for (const [path, url] of Object.entries(value)) {
    const suffix = eligibleSuffix(path);
    if ((production && mediaScope(path) !== scope) || !suffix || typeof url !== 'string' || !url.startsWith(appMedia)
        || !url.endsWith(suffix) || !/^[a-f0-9]{64}$/.test(url.slice(appMedia.length, -suffix.length))) {
      throw new Error(`Invalid shared media entry: ${path}`);
    }
    if (lowerPaths.has(path.toLowerCase())) throw new Error(`Duplicate shared media path: ${path}`);
    lowerPaths.add(path.toLowerCase());
    validated.set(path, url);
  }
  return validated;
}

export async function loadSharedMedia(): Promise<void> {
  if (!sharedMediaEnabled) return;
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const official = production && location.origin === 'https://eclawbot.com';
  if ((!loopback && !official)
      || !/^\/AiHankApps\/chinesewords\/b\/[A-Za-z0-9][A-Za-z0-9_-]{0,63}\/$/.test(base)
      || (production && !(location.pathname === '/AiHankApps/chinesewords/' || location.pathname === '/AiHankApps/chinesewords/index.html' || location.pathname.startsWith(base)))) {
    throw new Error(production ? 'Shared media requires the exact authorized elementary release location'
      : 'Shared media is restricted to local elementary release previews');
  }
  const manifest = await readMap('media-map.json');
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)
      || manifest.version !== (production ? 2 : 1)
      || Object.keys(manifest).length !== (production ? 3 : 2)) throw new Error('Invalid shared media map');
  if (production) {
    if (!Array.isArray(manifest.shards) || !manifest.shards.length
        || !manifest.shards.every((s: unknown) => typeof s === 'string' && scopePattern.test(s))
        || new Set(manifest.shards).size !== manifest.shards.length) throw new Error('Invalid shared media shards');
    shards = new Set(manifest.shards);
  }
  entries = validateEntries(manifest.entries);
}

export function loadLessonMedia(scope: string): Promise<void> {
  if (!production || !shards.has(scope)) return Promise.resolve();
  let result = pending.get(scope);
  if (!result) {
    result = readMap(`media-map/${scope}.json`).then(manifest => {
      if (!manifest || manifest.version !== 1 || Object.keys(manifest).length !== 2) throw new Error('Invalid shared media shard');
      for (const [key, url] of validateEntries(manifest.entries, scope)) entries!.set(key, url);
    });
    pending.set(scope, result);
    void result.catch(() => { if (pending.get(scope) === result) pending.delete(scope); });
  }
  return result;
}

export async function loadRecordingMedia(paths: string[]): Promise<void> {
  if (!production) return;
  const scopes = new Set(paths.filter(path => eligibleSuffix(path)).map(mediaScope));
  await Promise.all([...scopes].filter((scope): scope is string => scope !== undefined).map(loadLessonMedia));
}


export function mediaUrl(legacyPath: string): string {
  if (!sharedMediaEnabled) return `${base}${legacyPath}`;
  const path = legacyPath.split('?', 1)[0];
  const isCandidate = path.startsWith('art/') && path.endsWith('.webp')
    || path.startsWith('voice/') && /\.mp3(?:\.b64)?$/.test(path);
  if (!isCandidate) return `${base}${legacyPath}`;
  if (!eligibleSuffix(path)) throw new Error(`Invalid shared media path: ${path}`);
  const url = entries?.get(path);
  if (!url) throw new Error(`Missing shared media entry: ${path}`);
  return url;
}

/** 這張圖現在能不能直接顯示（清單已經載到）。不是正式版打包時一律可以。 */
export function hasMedia(legacyPath: string): boolean {
  return !sharedMediaEnabled || !!entries?.has(legacyPath);
}

/** 顯示別課或共用的圖之前先把它那一小包清單載好；載不到回 false，畫面自己退回別的圖。 */
export async function loadArtMedia(id: string): Promise<boolean> {
  const path = `art/${id}.webp`;
  try { await loadRecordingMedia([path]); } catch { return false; }
  return hasMedia(path);
}

export function isSharedRecording(url: string): boolean {
  return sharedMediaEnabled && url.startsWith(appMedia);
}

/** Eligible art uses the strict map on shared previews; no removed path fallback. */
export const artMediaUrl = mediaUrl;
