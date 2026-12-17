import { useEffect, useMemo, useRef, useState } from 'react';
import { lineCatalog, type CompanionRole, type LineCategory } from '../speech/companions';
import { sayCompanion } from '../speech/say';
import { loadProgress } from '../progress/progress';
import './companion-stage.css';
import './companion-rig.css';

// 看板 #118 角色上畫面；看板 #152 照 #40 規格升級為分層骨骼式動畫模型：
// 頭/眼/嘴/雙臂/身體/配件各自成群，依情境播放待機呼吸眨眼、說話嘴型、
// 答對、答錯鼓勵、揮手/休息、慶祝與各角色專屬動作（小澄指字思考、
// 阿橘大笑握拳、小芽葉子搖依進度長大開花、老師指黑板拍手揮手）。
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

function Face({ cx, cy, eyeDx, eyeR, mouthY, mouthW }: {
  cx: number; cy: number; eyeDx: number; eyeR: number; mouthY: number; mouthW: number;
}) {
  return (<>
    <g className="rig-eyes">
      <circle cx={cx - eyeDx} cy={cy} r={eyeR} fill="#33302b" />
      <circle cx={cx + eyeDx} cy={cy} r={eyeR} fill="#33302b" />
      <circle cx={cx - eyeDx + eyeR * 0.35} cy={cy - eyeR * 0.35} r={eyeR * 0.32} fill="#fff" />
      <circle cx={cx + eyeDx + eyeR * 0.35} cy={cy - eyeR * 0.35} r={eyeR * 0.32} fill="#fff" />
    </g>
    <g className="rig-eyes-happy" stroke="#33302b" strokeWidth="2.6" fill="none" strokeLinecap="round">
      <path d={`M${cx - eyeDx - eyeR - 1} ${cy + 1} Q${cx - eyeDx} ${cy - eyeR - 2.5} ${cx - eyeDx + eyeR + 1} ${cy + 1}`} />
      <path d={`M${cx + eyeDx - eyeR - 1} ${cy + 1} Q${cx + eyeDx} ${cy - eyeR - 2.5} ${cx + eyeDx + eyeR + 1} ${cy + 1}`} />
    </g>
    <g className="rig-eyes-closed" stroke="#33302b" strokeWidth="2.6" fill="none" strokeLinecap="round">
      <path d={`M${cx - eyeDx - eyeR - 1} ${cy - 1} Q${cx - eyeDx} ${cy + eyeR + 2} ${cx - eyeDx + eyeR + 1} ${cy - 1}`} />
      <path d={`M${cx + eyeDx - eyeR - 1} ${cy - 1} Q${cx + eyeDx} ${cy + eyeR + 2} ${cx + eyeDx + eyeR + 1} ${cy - 1}`} />
    </g>
    <circle cx={cx - eyeDx - 7} cy={mouthY - 2} r="5" fill="#ffb3a0" opacity="0.85" />
    <circle cx={cx + eyeDx + 7} cy={mouthY - 2} r="5" fill="#ffb3a0" opacity="0.85" />
    <path className="rig-mouth-smile" d={`M${cx - mouthW} ${mouthY} Q${cx} ${mouthY + mouthW * 0.95} ${cx + mouthW} ${mouthY}`}
      stroke="#c25e4a" strokeWidth="2.8" fill="none" strokeLinecap="round" />
    <ellipse className="rig-mouth-open" cx={cx} cy={mouthY + 2.5} rx={mouthW * 0.62} ry={mouthW * 0.72} fill="#8a3b2e" />
  </>);
}

function Sparkles() {
  return (
    <g className="rig-sparkles" fill="#f5b942">
      <path d="M14 22 l2.2 5 5 2.2 -5 2.2 -2.2 5 -2.2 -5 -5 -2.2 5 -2.2Z" />
      <path d="M86 16 l1.8 4.2 4.2 1.8 -4.2 1.8 -1.8 4.2 -1.8 -4.2 -4.2 -1.8 4.2 -1.8Z" />
      <circle cx="90" cy="44" r="2.6" /><circle cx="10" cy="48" r="2.6" />
    </g>);
}

function Zzz() {
  return (
    <g className="rig-zzz" fill="#7a8fb5" fontWeight="800" fontFamily="inherit">
      <text x="76" y="26" fontSize="13">Z</text>
      <text x="85" y="16" fontSize="10">z</text>
    </g>);
}

export function CompanionFigure({ role, size = 84, action = 'idle', growth }: {
  role: CompanionRole; size?: number; action?: CompanionAction; growth?: number;
}) {
  const common = {
    width: size, height: size, viewBox: '0 0 100 100', role: 'img' as const,
    'aria-label': companionNames[role], className: 'rig',
    'data-testid': 'companion-figure', 'data-role': role, 'data-action': action,
  };
  if (role === 'xiaoya') {
    const g = growth ?? xiaoyaGrowth();
    const leafScale = 0.72 + g * 0.55;
    return (
      <svg {...common}>
        <defs>
          <radialGradient id="rig-xiaoya-body" cx="38%" cy="30%" r="80%">
            <stop offset="0%" stopColor="#e8f79a" /><stop offset="100%" stopColor="#b8dd55" />
          </radialGradient>
        </defs>
        <ellipse cx="50" cy="90" rx="25" ry="5.5" fill="#0002" />
        <g className="rig-whole">
          <g className="rig-body">
            <ellipse cx="38" cy="88" rx="8" ry="4.5" fill="#8fce62" />
            <ellipse cx="62" cy="88" rx="8" ry="4.5" fill="#8fce62" />
            <circle cx="50" cy="59" r="31" fill="url(#rig-xiaoya-body)" />
            <ellipse cx="38" cy="42" rx="11" ry="7" fill="#fff" opacity="0.35" />
            <g className="rig-arm-l"><path d="M24 62 Q14 66 12 74" stroke="#9ed45e" strokeWidth="8" fill="none" strokeLinecap="round" /></g>
            <g className="rig-arm-r"><path d="M76 62 Q86 66 88 74" stroke="#9ed45e" strokeWidth="8" fill="none" strokeLinecap="round" /></g>
          </g>
          <g className="rig-head">
            <g transform={`translate(50 30) scale(${leafScale}) translate(-50 -30)`}>
              <g className="rig-leaf-l"><path d="M50 28 C38 9 21 8 15 17 C25 30 42 32 50 28Z" fill="#58b368" /></g>
              <g className="rig-leaf-r"><path d="M50 28 C62 9 79 8 85 17 C75 30 58 32 50 28Z" fill="#7ed491" /></g>
            </g>
            {g >= 1 && (
              <g className="rig-flower">
                {[0, 72, 144, 216, 288].map((a) => (
                  <ellipse key={a} cx="50" cy="14" rx="5" ry="8" fill="#ff9ec4"
                    transform={`rotate(${a} 50 22)`} />
                ))}
                <circle cx="50" cy="22" r="5" fill="#ffd66e" />
              </g>)}
            <Face cx={50} cy={55} eyeDx={12} eyeR={4} mouthY={67} mouthW={8} />
          </g>
          <Sparkles /><Zzz />
        </g>
      </svg>);
  }
  const girl = role === 'xiaocheng';
  const teacher = role === 'teacher';
  const skin = '#ffd9b8';
  const clothes = teacher ? '#4e9a6a' : girl ? '#7ab5e8' : '#f08c3c';
  const clothesDark = teacher ? '#3d7d55' : girl ? '#5b97cf' : '#d9742a';
  return (
    <svg {...common}>
      <defs>
        <radialGradient id={`rig-face-${role}`} cx="40%" cy="32%" r="80%">
          <stop offset="0%" stopColor="#ffe7cc" /><stop offset="100%" stopColor={skin} />
        </radialGradient>
        <linearGradient id={`rig-clothes-${role}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={clothes} /><stop offset="100%" stopColor={clothesDark} />
        </linearGradient>
      </defs>
      <ellipse cx="50" cy="94" rx="25" ry="5" fill="#0002" />
      <g className="rig-whole">
        {teacher && <path d="M27 32 Q24 76 33 86 L67 86 Q76 76 73 32 Q50 13 27 32Z" fill="#3a2e2a" />}
        <g className="rig-body">
          <path d="M40 84 L38 93 M60 84 L62 93" stroke={skin} strokeWidth="8" strokeLinecap="round" />
          <ellipse cx="37" cy="94" rx="7" ry="3.6" fill={teacher ? '#8a6a42' : '#e85d75'} />
          <ellipse cx="63" cy="94" rx="7" ry="3.6" fill={teacher ? '#8a6a42' : '#4a90d9'} />
          {teacher
            ? <><path d="M34 86 L40 60 Q50 54 60 60 L66 86Z" fill={`url(#rig-clothes-${role})`} />
                <path d="M33 86 L67 86 L71 95 L29 95Z" fill="#e8dcc0" /></>
            : <path d="M31 88 L37 60 Q50 53 63 60 L69 88 Q50 94 31 88Z" fill={`url(#rig-clothes-${role})`} />}
          <ellipse cx="43" cy="66" rx="7" ry="10" fill="#fff" opacity="0.22" />
          <circle cx="37" cy="62" r="6.5" fill={clothes} /><circle cx="63" cy="62" r="6.5" fill={clothes} />
        </g>
        <g className="rig-head">
          <circle cx="50" cy="38" r="21" fill={`url(#rig-face-${role})`} />
          {girl && (<>
            <path d="M28 40 Q28 13 50 13 Q72 13 72 40 Q63 23 50 24 Q37 23 28 40Z" fill="#5a3a28" />
            <g className="rig-bow">
              <path d="M67 15 L82 6 L81 23Z M67 15 L53 6 L54 23Z" fill="#4a90d9" />
              <circle cx="67" cy="15" r="4.2" fill="#2f6fb3" />
            </g>
          </>)}
          {!girl && !teacher && (
            <path d="M28 37 Q30 12 52 13 Q71 14 72 34 Q59 21 44 23 Q34 25 28 37Z" fill="#2e2a26" />)}
          {teacher && (
            <path d="M30 39 Q33 17 50 17 Q67 17 70 39 Q59 25 50 27 Q41 25 30 39Z" fill="#3a2e2a" />)}
          <Face cx={50} cy={40} eyeDx={8} eyeR={2.9} mouthY={50} mouthW={7} />
        </g>
        <g className="rig-body">
          <g className="rig-arm-l">
            <path d="M38 63 Q27 70 25 81" stroke={skin} strokeWidth="8.5" fill="none" strokeLinecap="round" />
          </g>
          <g className="rig-arm-r">
            <path d="M62 63 Q73 70 75 81" stroke={skin} strokeWidth="8.5" fill="none" strokeLinecap="round" />
          </g>
        </g>
        <Sparkles /><Zzz />
      </g>
    </svg>);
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
