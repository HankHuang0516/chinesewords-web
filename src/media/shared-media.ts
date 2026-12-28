const base = import.meta.env.BASE_URL;
const flag = import.meta.env.VITE_CW_SHARED_MEDIA;
const production = flag === 'production';
export const sharedMediaEnabled = flag === '1' || production;
const appMedia = '/AiHankApps/bpmf/media/';
let entries: Map<string, string> | undefined;

function eligibleSuffix(path: string): string | undefined {
  if (!/^(art|voice)\/(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(path)) return;
  if (path.startsWith('art/') && path.endsWith('.webp')) return '.webp';
  if (path.startsWith('voice/') && path.endsWith('.mp3.b64')) return '.mp3.b64';
  if (path.startsWith('voice/') && path.endsWith('.mp3')) return '.mp3';
}

// Bound both response headers and body; retry only an actual transfer timeout.
class SharedMediaTimeout extends Error {}
async function readMap(filename: string, label: string) {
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
          if (!response.ok) throw new Error(`${label} HTTP ${response.status}`);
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

export async function loadSharedMedia(): Promise<void> {
  if (!sharedMediaEnabled) return;
  const match = /^\/AiHankApps\/bpmf\/b\/([A-Za-z0-9][A-Za-z0-9_-]{0,63})\/$/.exec(base);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const approvedOrigin = production && location.origin === 'https://eclawbot.com';
  const build = match?.[1];
  if (!build || (!loopback && !approvedOrigin)) {
    throw new Error('Shared media is restricted to approved BPMF releases');
  }
  if (production) {
    const marker = await readMap('cw-shared-media-enabled.txt', 'Shared media marker');
    if (!marker || typeof marker !== 'object' || Array.isArray(marker) || Object.keys(marker).length !== 6
        || marker.version !== 2 || marker.app !== 'bpmf' || marker.build !== build || marker.base !== base
        || marker.mode !== 'shared' || marker.audience !== 'production') {
      throw new Error('Shared media marker does not match selected BPMF release');
    }
  }
  const manifest = await readMap('media-map.json', 'Shared media map');
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)
      || manifest.version !== 1 || !manifest.entries || typeof manifest.entries !== 'object'
      || Array.isArray(manifest.entries) || !Object.keys(manifest.entries).length) throw new Error('Invalid shared media map');
  const validated = new Map<string, string>();
  const lowerPaths = new Set<string>();
  for (const [path, url] of Object.entries(manifest.entries)) {
    const suffix = eligibleSuffix(path);
    if (!suffix || typeof url !== 'string' || !url.startsWith(appMedia)
        || !url.endsWith(suffix) || !/^[a-f0-9]{64}$/.test(url.slice(appMedia.length, -suffix.length))) {
      throw new Error(`Invalid shared media entry: ${path}`);
    }
    if (lowerPaths.has(path.toLowerCase())) throw new Error(`Duplicate shared media path: ${path}`);
    lowerPaths.add(path.toLowerCase());
    validated.set(path, url);
  }
  entries = validated;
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

export function isSharedRecording(url: string): boolean {
  return sharedMediaEnabled && url.startsWith(appMedia);
}

/** Eligible art uses the strict map on shared previews; no removed path fallback. */
export const artMediaUrl = mediaUrl;
