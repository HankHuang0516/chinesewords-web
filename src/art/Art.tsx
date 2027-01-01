import { artMediaUrl, hasMedia } from '../media/shared-media';
import { useEffect, useState } from 'react';

/**
 * 美術插槽：用 id 讀 public/art/<id>.webp（清單見 docs/art/manifest.json）。
 * 缺少裝飾圖時不顯示檔名，也不退回 emoji。
 * alt 用 art 描述；純裝飾圖傳 decorative（aria-hidden、alt 空）。
 */
export function artHash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36).padStart(7, '0');
}

/** 教材圖 id：同一課 art 描述相同就是同一張（與 scripts/gen-art-manifest.mjs 相同演算法）。 */
export function lessonArtId(lessonId: string, art: string): string {
  return `${lessonId}/${artHash(art)}`;
}

export function storyArtId(lessonId: string, storyTitle: string, pageIndex: number, text: string): string {
  return lessonArtId(lessonId, `故事《${storyTitle}》第${pageIndex + 1}頁：${text}`);
}

type ArtProps = {
  id: string;
  alt?: string;
  decorative?: boolean;
  className?: string;
  missingText?: string;
};

declare const __ART_FILES__: string[];
const availableArt = new Set(__ART_FILES__);
export const isArtBundled = (id: string) => availableArt.has(id);
const hasArt = (id: string) => import.meta.env.DEV || isArtBundled(id);
const optionalFallback: Record<string, string | null> = {
  party: 'star', book: null, puzzle: 'play', eye: null, 'finger-up': null, home: 'stage-skins/back',
};

export function Art(props: ArtProps) {
  const name = props.id.startsWith('ui/') ? props.id.slice(3) : '';
  const fallback = optionalFallback[name];
  if (Object.hasOwnProperty.call(optionalFallback, name) && !hasArt(props.id) && fallback && hasArt(`ui/${fallback}`)) {
    const id = `ui/${fallback}`;
    return <ArtImage {...props} id={id} />;
  }
  return <ArtImage {...props} />;
}

function ArtImage({
  id,
  alt,
  decorative,
  className,
  missingText,
}: ArtProps) {
  const [missing, setMissing] = useState(false);
  // #1330: keep the previous decoded image on screen until the new one is
  // decoded, instead of flashing an empty slot while it loads.
  const [shown, setShown] = useState<{ id: string; src: string } | null>(null);
  // 圖還沒生出來（未開放冊的測驗/故事圖）或共用清單還沒載到這一張時，
  // 直接顯示「插圖準備中」佔位，不要呼叫 artMediaUrl 讓整頁當掉（看板卡1546）。
  const ready = hasArt(id) && hasMedia(`art/${id}.webp`);
  const src = ready ? artMediaUrl(`art/${id}.webp`) : '';
  useEffect(() => {
    let alive = true;
    if (!ready) return;
    if (decodedArt.has(id)) {
      setShown({ id, src });
      setMissing(false);
      return;
    }
    preloadArt(id, src)
      .then(() => { if (alive) { setShown({ id, src }); setMissing(false); } })
      .catch(() => { if (alive) setMissing(true); });
    return () => { alive = false; };
  }, [id, src, ready]);
  const label = decorative ? '' : (alt ?? '插圖');
  if (!shown && (missing || !ready)) {
    return (
      <span
        className={`art-slot art-placeholder${decorative ? ' art-placeholder-decoration' : ''}${className ? ` ${className}` : ''}`}
        data-art-id={id}
        role={decorative ? undefined : 'img'}
        aria-label={decorative ? undefined : label}
        aria-hidden={decorative || undefined}
      >
        {!decorative && <span className="art-placeholder-id">{import.meta.env.DEV ? id : (missingText ?? '插圖準備中')}</span>}
      </span>
    );
  }
  return (
    <img
      className={`art-slot${className ? ` ${className}` : ''}`}
      data-art-id={shown?.id ?? id}
      src={shown?.src ?? src}
      alt={label}
      aria-hidden={decorative || undefined}
      draggable={false}
      onLoad={(e) => { rememberDecoded(shown?.id ?? id, e.currentTarget); }}
      onError={() => setMissing(true)}
    />
  );
}


/**
 * 看板 #1330：換頁/答錯換圖時，新圖載入+解碼完成前保留上一張已解碼的圖，
 * 不露出灰白 placeholder。已解碼的圖留在模組快取重用（上限 80 張，LRU 淘汰），
 * 同一張第二次出現直接顯示、不再等解碼。
 */
const decodedArt = new Map<string, HTMLImageElement>();
let lastShownBg: { id: string; src: string } | null = null;

function rememberDecoded(id: string, img: HTMLImageElement) {
  decodedArt.delete(id);
  decodedArt.set(id, img);
  while (decodedArt.size > 80) {
    const oldest = decodedArt.keys().next().value;
    if (oldest === undefined) break;
    decodedArt.delete(oldest);
  }
}

function preloadArt(id: string, src: string): Promise<HTMLImageElement | null> {
  const cached = decodedArt.get(id);
  if (cached) return Promise.resolve(cached);
  if (typeof Image === 'undefined') return Promise.resolve(null);
  const img = new Image();
  img.src = src;
  const ready = typeof img.decode === 'function'
    ? img.decode().then(() => img)
    : new Promise<HTMLImageElement>((resolve, reject) => {
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(id));
      });
  return ready.then((loaded) => {
    if (loaded) rememberDecoded(id, loaded);
    return loaded;
  });
}

/** 一排星星（計分用），取代文字星星。 */
export function ArtStars({ count, empty = 0 }: { count: number; empty?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <Art key={`s${i}`} id="ui/star" alt="星星" decorative className="art-inline" />
      ))}
      {Array.from({ length: empty }, (_, i) => (
        <Art key={`e${i}`} id="ui/star-empty" alt="空心星星" decorative className="art-inline" />
      ))}
    </>
  );
}

/**
 * 全螢幕背景圖插槽：public/art/bg/<畫面>-tablet.webp / -phone.webp
 * （地圖是 bg/map-<課號>-tablet/phone，清單見 docs/art/manifest.json 背景圖）。
 * 圖還沒生出來時顯示中性佔位底色，不退回 emoji、不破版面。
 * 版面之後照目標圖調整：位置/遮罩濃度集中在 styles.css 的 --bg-* 變數。
 */
export type BgScreen =
  | 'home' | 'char-stroke' | 'char-word' | 'char-sentence'
  | 'load-loading' | 'load-error' | 'load-offline' | 'locked-grade'
  | 'quiz-correct' | 'quiz-wrong' | 'quiz-result'
  | 'quiz' | 'story' | 'complete' | 'parent' | 'settings' | 'about'
  | `map-${string}`;

export function bgId(screen: BgScreen, variant: 'tablet' | 'phone'): string {
  return `bg/${screen}-${variant}`;
}

export function ScreenBg({ screen }: { screen: BgScreen }) {
  const [variant, setVariant] = useState<'tablet' | 'phone'>(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 640px)').matches
      ? 'phone'
      : 'tablet',
  );
  const [missing, setMissing] = useState(false);
  // 畫面或裝置尺寸變了就重新試載對應背景
  const requestedId = bgId(screen, variant);
  // Hank #120: map backgrounds contained a painted road that never lines up
  // with the real station route at desktop widths. Use the non-road home
  // scene (grass/rainbow/trees) so the drawn route is the only road.
  const id = screen.startsWith('map-') ? bgId('home', variant) : requestedId;
  const [triedId, setTriedId] = useState(id);
  if (triedId !== id) {
    setTriedId(id);
    setMissing(false);
  }
  // #1330: keep the previous decoded background (even across screen
  // remounts) until the requested one has loaded and decoded.
  const [shown, setShown] = useState<{ id: string; src: string } | null>(() => lastShownBg);
  const ready = hasArt(id) && hasMedia(`art/${id}.webp`);
  const src = ready ? artMediaUrl(`art/${id}.webp`) : '';
  useEffect(() => {
    let alive = true;
    if (!ready) return;
    if (decodedArt.has(id)) {
      const next = { id, src };
      lastShownBg = next;
      setShown(next);
      setMissing(false);
      return;
    }
    preloadArt(id, src)
      .then(() => {
        if (!alive) return;
        const next = { id, src };
        lastShownBg = next;
        setShown(next);
        setMissing(false);
      })
      .catch(() => { if (alive) setMissing(true); });
    return () => { alive = false; };
  }, [id, src, ready]);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)');
    const onChange = (e: MediaQueryListEvent) => setVariant(e.matches ? 'phone' : 'tablet');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return (
    <div className="screen-bg" data-testid="screen-bg" data-bg-id={shown?.id ?? id} data-requested-bg-id={requestedId} data-art-missing={!shown && (missing || !ready) || undefined} aria-hidden="true">
      {(shown || (!missing && ready)) && (
        <img
          key={shown?.id ?? id}
          className="screen-bg-img"
          src={shown?.src ?? src}
          alt=""
          draggable={false}
          onError={() => setMissing(true)}
        />
      )}
      <div className="screen-bg-overlay" />
    </div>
  );
}
