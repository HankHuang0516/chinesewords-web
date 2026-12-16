import { useMemo, useState } from 'react';
import { lineCatalog, type CompanionRole, type LineCategory } from '../speech/companions';
import { sayCompanion } from '../speech/say';
import './companion-stage.css';

// 看板 #118：角色實際上畫面。黏土風角色圖（照 #40 設定：小澄藍蝴蝶結、
// 阿橘橘衣、小芽黃綠圓身體兩片葉子、林老師黑長髮綠上衣），台詞泡泡顯示
// #88 目錄文字，點角色播該角色固定聲音（#54 音檔，?v=118 解碼）。
export const companionNames: Record<string, string> = {
  xiaocheng: '小澄', aju: '阿橘', xiaoya: '小芽', teacher: '林老師',
};

export function CompanionFigure({ role, size = 84 }: { role: CompanionRole; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 100 100', role: 'img' as const, 'aria-label': companionNames[role] };
  if (role === 'xiaoya') return (
    <svg {...common} data-testid="companion-figure" data-role={role}>
      <ellipse cx="50" cy="88" rx="26" ry="6" fill="#0002" />
      <path d="M50 26 C38 8 22 8 16 16 C26 28 42 30 50 26Z" fill="#58b368" />
      <path d="M50 26 C62 8 78 8 84 16 C74 28 58 30 50 26Z" fill="#7ed491" />
      <circle cx="50" cy="58" r="32" fill="#cde86b" />
      <circle cx="38" cy="54" r="4" fill="#333" /><circle cx="62" cy="54" r="4" fill="#333" />
      <circle cx="30" cy="66" r="6" fill="#ffb3a0" /><circle cx="70" cy="66" r="6" fill="#ffb3a0" />
      <path d="M42 66 Q50 74 58 66" stroke="#333" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>);
  if (role === 'teacher') return (
    <svg {...common} data-testid="companion-figure" data-role={role}>
      <ellipse cx="50" cy="92" rx="26" ry="5" fill="#0002" />
      <path d="M28 30 Q26 78 34 84 L66 84 Q74 78 72 30 Q50 12 28 30Z" fill="#3a2e2a" />
      <circle cx="50" cy="40" r="19" fill="#ffd9b8" />
      <path d="M31 38 Q34 18 50 18 Q66 18 69 38 Q58 26 50 28 Q42 26 31 38Z" fill="#3a2e2a" />
      <circle cx="43" cy="42" r="2.6" fill="#333" /><circle cx="57" cy="42" r="2.6" fill="#333" />
      <path d="M44 51 Q50 56 56 51" stroke="#c25e4a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M34 84 L40 62 Q50 56 60 62 L66 84Z" fill="#4e9a6a" />
      <path d="M36 84 L64 84 L68 94 L32 94Z" fill="#e8dcc0" />
    </svg>);
  const girl = role === 'xiaocheng';
  return (
    <svg {...common} data-testid="companion-figure" data-role={role}>
      <ellipse cx="50" cy="92" rx="26" ry="5" fill="#0002" />
      <circle cx="50" cy="38" r="21" fill="#ffd9b8" />
      {girl
        ? <><path d="M29 38 Q30 14 50 14 Q70 14 71 38 Q62 24 50 25 Q38 24 29 38Z" fill="#5a3a28" />
            <path d="M66 16 L80 8 L79 24Z M66 16 L54 8 L55 24Z" fill="#4a90d9" /><circle cx="66" cy="16" r="4" fill="#2f6fb3" /></>
        : <path d="M29 36 Q32 13 52 14 Q70 15 71 34 Q58 22 44 24 Q34 26 29 36Z" fill="#2e2a26" />}
      <circle cx="42" cy="40" r="2.8" fill="#333" /><circle cx="58" cy="40" r="2.8" fill="#333" />
      <circle cx="34" cy="48" r="5" fill="#ffb3a0" /><circle cx="66" cy="48" r="5" fill="#ffb3a0" />
      <path d="M43 49 Q50 55 57 49" stroke="#c25e4a" strokeWidth="2.8" fill="none" strokeLinecap="round" />
      <path d="M32 92 L38 62 Q50 56 62 62 L68 92Z" fill={girl ? '#7ab5e8' : '#f08c3c'} />
      <path d="M38 66 Q26 74 24 84" stroke="#ffd9b8" strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M62 66 Q74 58 78 48" stroke="#ffd9b8" strokeWidth="8" fill="none" strokeLinecap="round" />
    </svg>);
}

const audioCategory: Record<LineCategory, number> = {
  greeting: 0, prompt: 0, hint: 3, wrong1: 2, wrong2: 2, correct: 4, rest: 5, ending: 5, story: 4,
};

export function CompanionStage({ roles, category, testId = 'companion-stage' }: {
  roles: CompanionRole[]; category: LineCategory; testId?: string;
}) {
  const [active, setActive] = useState(roles[0]);
  const line = useMemo(() => {
    const lines = lineCatalog[active]?.[category] ?? [];
    return lines[new Date().getDate() % Math.max(1, lines.length)] ?? '';
  }, [active, category]);
  const speak = (role: CompanionRole) => { setActive(role); sayCompanion(role, audioCategory[category]); };
  return (
    <section className="companion-stage" data-testid={testId} aria-label="陪伴角色">
      <div className="companion-figures">
        {roles.slice(0, 3).map((role) => (
          <button key={role} type="button" className={`companion-btn${role === active ? ' active' : ''}`}
            data-testid="companion-btn" data-role={role}
            aria-label={`聽${companionNames[role]}說話`} onClick={() => speak(role)}>
            <CompanionFigure role={role} />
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
