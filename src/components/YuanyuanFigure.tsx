import React, { useEffect, useState } from 'react';
import './companion-rig.css';

// 看板 #152 Hank #131：圓圓改用 AI 生圖再轉動畫。AI 生黏土風姿勢圖
// （待機/說話/慶祝/鼓勵/揮手/休息＋本領：跳/轉圈/拍手/擁抱/唱歌/謝謝，
// 去背切幀，public/companions-ai/yuanyuan/<動作>.webp.b64），依情境與
// #101 本領表播放姿勢幀序列＋分層微動。長相與固定聲音不換。
export type YuanyuanAction =
  | 'idle' | 'talking' | 'correct' | 'encourage' | 'wave' | 'rest'
  | 'celebrate' | 'jump' | 'spin' | 'clap' | 'hug' | 'sway' | 'sing' | 'dance' | 'door';

/** #101 本領表 → 動作。 */
export function abilityAction(ability: string | null | undefined): YuanyuanAction {
  switch (ability) {
    case '揮手': case '謝謝揮手': return 'wave';
    case '跳': return 'jump';
    case '轉圈': return 'spin';
    case '拍手': return 'clap';
    case '抱抱': return 'hug';
    case '搖一搖': return 'sway';
    case '唱歌': return 'sing';
    case '跳舞': return 'dance';
    case '開大門': return 'door';
    default: return 'idle';
  }
}

// 動作 → AI 姿勢幀序列與播放間隔 ms（不同姿勢間切換＝真的姿勢動畫）。
export const yuanyuanPoseSequences: Record<YuanyuanAction, { frames: string[]; ms: number }> = {
  idle: { frames: ['idle', 'idle', 'idle', 'rest'], ms: 900 },
  talking: { frames: ['talking', 'idle'], ms: 340 },
  correct: { frames: ['celebrate', 'clap'], ms: 420 },
  encourage: { frames: ['encourage', 'idle'], ms: 650 },
  wave: { frames: ['wave', 'thanks'], ms: 520 },
  rest: { frames: ['rest'], ms: 1600 },
  celebrate: { frames: ['celebrate', 'clap', 'jump'], ms: 380 },
  jump: { frames: ['jump', 'idle'], ms: 460 },
  spin: { frames: ['spin', 'dance'], ms: 460 },
  clap: { frames: ['clap', 'celebrate'], ms: 380 },
  hug: { frames: ['hug', 'encourage'], ms: 700 },
  sway: { frames: ['encourage', 'wave'], ms: 560 },
  sing: { frames: ['sing', 'talking'], ms: 460 },
  dance: { frames: ['dance', 'spin', 'jump'], ms: 420 },
  door: { frames: ['hug', 'wave'], ms: 650 },
};

// A stalled header or body must not permanently occupy the image cache.
async function downloadImage(url: string): Promise<string> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout>;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('Companion image download timed out'));
      controller.abort();
    }, 15_000);
  });
  try {
    const download = fetch(url, { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.text(); });
    return `data:image/webp;base64,${(await Promise.race([download, deadline])).trim()}`;
  } finally {
    clearTimeout(timer!);
  }
}

type LoadedImage = { src: string; name: string; request: Promise<string> };
const frameCache = new Map<string, Promise<string>>();
function frameUrl(frame: string): Promise<string> {
  let hit = frameCache.get(frame);
  if (!hit) {
    hit = downloadImage(`${import.meta.env.BASE_URL}companions-ai/yuanyuan/${frame}.webp.b64?v=152`)
      .catch((error) => { frameCache.delete(frame); throw error; });
    frameCache.set(frame, hit);
  }
  return hit;
}

// Hank #133：動畫裝飾一律 AI 生圖（星星/音符/Zzz 黏土圖去背切幀，
// public/companions-ai/decor/*.webp.b64），嚴禁 CSS/SVG 幾何形狀組件。
const decorCache = new Map<string, Promise<string>>();
function DecorImg({ name, className }: { name: string; className: string }) {
  const [image, setImage] = useState<LoadedImage>();
  useEffect(() => { let live = true;
    let hit = decorCache.get(name);
    if (!hit) { hit = downloadImage(`${import.meta.env.BASE_URL}companions-ai/decor/${name}.webp.b64?v=152`)
      .catch((error) => { decorCache.delete(name); throw error; }); decorCache.set(name, hit); }
    const request = hit;
    request.then((src) => { if (live) setImage({ src, name, request }); }).catch(() => {});
    return () => { live = false; }; }, [name]);
  return image ? <img className={className} src={image.src} alt="" aria-hidden draggable={false}
    onError={() => {
      if (decorCache.get(image.name) === image.request) decorCache.delete(image.name);
      setImage((current) => current === image ? undefined : current);
    }} /> : null;
}

export function YuanyuanFigure({ size = 84, action = 'idle' }: {
  size?: number; action?: YuanyuanAction;
}) {
  const seq = yuanyuanPoseSequences[action];
  const [tick, setTick] = useState(0);
  const [image, setImage] = useState<LoadedImage>();
  useEffect(() => {
    setTick(0);
    if (seq.frames.length < 2) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setTick((t) => t + 1), seq.ms);
    return () => window.clearInterval(id);
  }, [action, seq.frames.length, seq.ms]);
  const frame = seq.frames[tick % seq.frames.length];
  useEffect(() => {
    let live = true;
    const request = frameUrl(frame);
    request.then((src) => { if (live) setImage({ src, name: frame, request }); }).catch(() => {});
    return () => { live = false; };
  }, [frame]);
  return (
    <span className="rig ai-sprite" role="img" aria-label="圓圓"
      data-testid="companion-figure" data-role="yuanyuan" data-action={action} data-frame={frame}
      style={{ '--rig-size': `${size}px` } as React.CSSProperties}>
      {image && <img className="ai-sprite-img" src={image.src} alt="" draggable={false}
        onError={() => {
          if (frameCache.get(image.name) === image.request) frameCache.delete(image.name);
          setImage((current) => current === image ? undefined : current);
        }} />}
      {(action === 'celebrate' || action === 'correct' || action === 'clap') && (<>
        <DecorImg name="sparkle" className="ai-decor ai-decor-left" />
        <DecorImg name="sparkle" className="ai-decor ai-decor-right" /></>)}
      {action === 'sing' && (<>
        <DecorImg name="note" className="ai-decor ai-decor-right" />
        <DecorImg name="note" className="ai-decor ai-decor-left" /></>)}
      {action === 'rest' && <DecorImg name="zzz" className="ai-decor ai-decor-zzz" />}
    </span>
  );
}
