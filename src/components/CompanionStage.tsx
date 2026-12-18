import { useEffect, useMemo, useRef, useState } from 'react';
import { lineCatalog, type CompanionRole, type LineCategory } from '../speech/companions';
import { sayCompanion } from '../speech/say';
import { loadProgress } from '../progress/progress';
import './companion-stage.css';
import './companion-rig.css';

// 看板 #118 角色上畫面；看板 #152 Hank #131：虛擬人物改用 AI 生圖再轉動畫。
// 每位角色 AI 生黏土風姿勢圖（待機/說話/慶祝/鼓勵/揮手/休息，去背切幀，
// public/companions-ai/<角色>/<動作>.webp.b64），依情境播放姿勢幀序列＋
// 分層微動（呼吸/眨眼閃幀/跳躍/揮手擺動）；小芽另有長大階段幀。
// 長相、台詞、固定聲音不換。
export const companionNames: Record<string, string> = {
  xiaocheng: '小澄', aju: '阿橘', xiaoya: '小芽', teacher: '林老師',
};

export type CompanionAction =
  | 'idle' | 'talking' | 'correct' | 'encourage' | 'wave' | 'rest'
  | 'celebrate' | 'point' | 'think' | 'laugh' | 'fist' | 'hug';

/** 情境分類 → 動作（角色專屬差異在這裡分流，照 #40 表情動作表）。 */
export function actionForCategory(role: CompanionRole, category: LineCategory): CompanionAction {
  switch (category) {
    case 'greeting': return 'wave';
    case 'prompt': return role === 'teacher' || role === 'xiaocheng' ? 'point' : 'idle';
    case 'hint': return role === 'xiaocheng' ? 'think' : 'encourage';
    case 'wrong1': case 'wrong2': return role === 'aju' ? 'fist' : 'encourage';
    case 'correct': return role === 'aju' ? 'laugh' : 'celebrate';
    case 'rest': return 'rest';
    case 'ending': return 'wave';
    case 'story': return 'correct';
    default: return 'idle';
  }
}

/** 小芽成長：學會的字越多葉子越大，學滿約 120 字開花（#40 主線）。 */
export function xiaoyaGrowth(): number {
  try {
    const p = loadProgress();
    const learned = Object.values(p.chars ?? {})
      .reduce((n, lesson) => n + Object.values(lesson).filter((c) => c.learnedAt).length, 0);
    return Math.min(1, learned / 120);
  } catch { return 0; }
}

// 動作 → 姿勢幀序列（AI 生圖切幀檔名）與播放間隔 ms。
// 序列在不同姿勢間切換＝真的姿勢動畫，不是整圖浮動縮放。
export const poseSequences: Record<CompanionAction, { frames: string[]; ms: number }> = {
  idle: { frames: ['idle', 'idle', 'idle', 'rest'], ms: 900 },
  talking: { frames: ['talking', 'idle'], ms: 340 },
  correct: { frames: ['celebrate', 'wave'], ms: 420 },
  celebrate: { frames: ['celebrate', 'wave', 'celebrate', 'encourage'], ms: 380 },
  encourage: { frames: ['encourage', 'idle'], ms: 650 },
  wave: { frames: ['wave', 'idle'], ms: 520 },
  rest: { frames: ['rest'], ms: 1600 },
  point: { frames: ['talking', 'idle'], ms: 700 },
  think: { frames: ['encourage', 'idle'], ms: 900 },
  laugh: { frames: ['celebrate', 'encourage'], ms: 360 },
  fist: { frames: ['encourage', 'celebrate'], ms: 450 },
  hug: { frames: ['wave', 'encourage'], ms: 700 },
};

const frameCache = new Map<string, Promise<string>>();
export function companionFrameUrl(role: string, frame: string): Promise<string> {
  const key = `${role}/${frame}`;
  let hit = frameCache.get(key);
  if (!hit) {
    hit = fetch(`${import.meta.env.BASE_URL}companions-ai/${key}.webp.b64?v=152`)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); })
      .then((t) => `data:image/webp;base64,${t.trim()}`);
    frameCache.set(key, hit);
  }
  return hit;
}

// Hank #133：動畫裝飾一律 AI 生圖（星星/Zzz 黏土圖去背切幀，
// public/companions-ai/decor/*.webp.b64），嚴禁 CSS/SVG 幾何形狀組件。
function DecorImg({ name, className }: { name: string; className: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => { let live = true;
    companionFrameUrl('decor', name).then((u) => { if (live) setSrc(u); }).catch(() => {});
    return () => { live = false; }; }, [name]);
  return src ? <img className={className} src={src} alt="" aria-hidden draggable={false} /> : null;
}

export function CompanionFigure({ role, size, action = 'idle', growth }: {
  role: CompanionRole; size?: number; action?: CompanionAction; growth?: number;
}) {
  const seq = poseSequences[action];
  const [tick, setTick] = useState(0);
  const [src, setSrc] = useState('');
  useEffect(() => {
    setTick(0);
    if (seq.frames.length < 2) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setTick((t) => t + 1), seq.ms);
    return () => window.clearInterval(id);
  }, [action, seq.frames.length, seq.ms]);
  // 小芽長大：待機時依進度顯示長大階段幀（0..5），其餘動作照姿勢幀。
  const growthFrame = role === 'xiaoya' && action === 'idle'
    ? `growth-${Math.min(5, Math.floor((growth ?? xiaoyaGrowth()) * 6))}` : null;
  const frame = growthFrame ?? seq.frames[tick % seq.frames.length];
  useEffect(() => {
    let live = true;
    companionFrameUrl(role, frame).then((u) => { if (live) setSrc(u); }).catch(() => {});
    return () => { live = false; };
  }, [role, frame]);
  return (
    <span className="rig ai-sprite" role="img" aria-label={companionNames[role]}
      data-testid="companion-figure" data-role={role} data-action={action} data-frame={frame}
      style={size ? { width: size, height: size } : undefined}>
      {src && <img className="ai-sprite-img" src={src} alt="" draggable={false} />}
      {(action === 'celebrate' || action === 'correct' || action === 'laugh') && (<>
        <DecorImg name="sparkle" className="ai-decor ai-decor-left" />
        <DecorImg name="sparkle" className="ai-decor ai-decor-right" /></>)}
      {action === 'rest' && <DecorImg name="zzz" className="ai-decor ai-decor-zzz" />}
    </span>);
}

const audioCategory: Record<LineCategory, number> = {
  greeting: 0, prompt: 0, hint: 3, wrong1: 2, wrong2: 2, correct: 4, rest: 5, ending: 5, story: 4,
};

export function CompanionStage({ roles, category, testId = 'companion-stage' }: {
  roles: CompanionRole[]; category: LineCategory; testId?: string;
}) {
  const [active, setActive] = useState(roles[0]);
  const [speaking, setSpeaking] = useState<CompanionRole | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const line = useMemo(() => {
    const lines = lineCatalog[active]?.[category] ?? [];
    return lines[new Date().getDate() % Math.max(1, lines.length)] ?? '';
  }, [active, category]);
  const speak = (role: CompanionRole) => {
    setActive(role);
    sayCompanion(role, audioCategory[category]);
    setSpeaking(role);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSpeaking(null), 2800);
  };
  return (
    <section className="companion-stage" data-testid={testId} aria-label="陪伴角色">
      <div className="companion-figures">
        {roles.slice(0, 3).map((role) => (
          <button key={role} type="button" className={`companion-btn${role === active ? ' active' : ''}`}
            data-testid="companion-btn" data-role={role}
            aria-label={`聽${companionNames[role]}說話`} onClick={() => speak(role)}>
            <CompanionFigure role={role}
              action={speaking === role ? 'talking'
                : role === active ? actionForCategory(role, category) : 'idle'} />
            <span className="companion-name">{companionNames[role]}</span>
          </button>
        ))}
      </div>
      <button type="button" className="companion-bubble" data-testid="companion-bubble" data-role={active}
        aria-label={`聽${companionNames[active]}說：${line}`} onClick={() => speak(active)}>
        <span className="companion-bubble-text">{line}</span>
        <span className="companion-speaker" aria-hidden>聽</span>
      </button>
    </section>
  );
}
