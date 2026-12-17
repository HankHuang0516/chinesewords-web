import './companion-rig.css';

// 看板 #152：圓圓（黏土小孩）分層骨骼式動畫模型，照 #40 規格：
// 圓圓身體、大大的頭；揮手/跳/轉圈/拍手/抱抱/睡覺，依 #101 本領表
// 學會哪個本領就做哪個動作。長相與固定聲音不換。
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

export function YuanyuanFigure({ size = 84, action = 'idle' }: {
  size?: number; action?: YuanyuanAction;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="圓圓"
      className="rig" data-testid="companion-figure" data-role="yuanyuan" data-action={action}>
      <defs>
        <radialGradient id="rig-yuanyuan-head" cx="40%" cy="30%" r="82%">
          <stop offset="0%" stopColor="#ffe9b8" /><stop offset="100%" stopColor="#ffd66e" />
        </radialGradient>
        <linearGradient id="rig-yuanyuan-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffb35c" /><stop offset="100%" stopColor="#f08c3c" />
        </linearGradient>
      </defs>
      <ellipse cx="50" cy="94" rx="24" ry="5" fill="#0002" />
      <g className="rig-whole">
        <g className="rig-body">
          <ellipse cx="39" cy="92" rx="8" ry="4" fill="#e85d75" />
          <ellipse cx="61" cy="92" rx="8" ry="4" fill="#4a90d9" />
          <path d="M32 90 Q30 64 50 62 Q70 64 68 90 Q50 96 32 90Z" fill="url(#rig-yuanyuan-body)" />
          <ellipse cx="43" cy="72" rx="7" ry="9" fill="#fff" opacity="0.25" />
          <circle cx="35" cy="66" r="6" fill="#f08c3c" /><circle cx="65" cy="66" r="6" fill="#f08c3c" />
        </g>
        <g className="rig-head">
          <circle cx="50" cy="38" r="25" fill="url(#rig-yuanyuan-head)" />
          <path d="M50 13 Q46 4 38 5 Q44 12 50 13 Q56 12 62 5 Q54 4 50 13Z" fill="#e8a93d" />
          <g className="rig-eyes">
            <circle cx="41" cy="38" r="3.4" fill="#33302b" /><circle cx="59" cy="38" r="3.4" fill="#33302b" />
            <circle cx="42.2" cy="36.8" r="1.1" fill="#fff" /><circle cx="60.2" cy="36.8" r="1.1" fill="#fff" />
          </g>
          <g className="rig-eyes-happy" stroke="#33302b" strokeWidth="2.8" fill="none" strokeLinecap="round">
            <path d="M36 39 Q41 33 46 39" /><path d="M54 39 Q59 33 64 39" />
          </g>
          <g className="rig-eyes-closed" stroke="#33302b" strokeWidth="2.8" fill="none" strokeLinecap="round">
            <path d="M36 37 Q41 42 46 37" /><path d="M54 37 Q59 42 64 37" />
          </g>
          <circle cx="33" cy="47" r="5.5" fill="#ffb3a0" opacity="0.9" />
          <circle cx="67" cy="47" r="5.5" fill="#ffb3a0" opacity="0.9" />
          <path className="rig-mouth-smile" d="M42 49 Q50 57 58 49" stroke="#c25e4a"
            strokeWidth="3" fill="none" strokeLinecap="round" />
          <ellipse className="rig-mouth-open" cx="50" cy="52" rx="5" ry="6" fill="#8a3b2e" />
        </g>
        <g className="rig-body">
          <g className="rig-arm-l">
            <path d="M36 67 Q26 73 24 83" stroke="#ffd66e" strokeWidth="9" fill="none" strokeLinecap="round" />
          </g>
          <g className="rig-arm-r">
            <path d="M64 67 Q74 73 76 83" stroke="#ffd66e" strokeWidth="9" fill="none" strokeLinecap="round" />
          </g>
        </g>
        <g className="rig-sparkles" fill="#f5b942">
          <path d="M12 24 l2.2 5 5 2.2 -5 2.2 -2.2 5 -2.2 -5 -5 -2.2 5 -2.2Z" />
          <path d="M88 18 l1.8 4.2 4.2 1.8 -4.2 1.8 -1.8 4.2 -1.8 -4.2 -4.2 -1.8 4.2 -1.8Z" />
          <circle cx="90" cy="46" r="2.6" /><circle cx="9" cy="50" r="2.6" />
        </g>
        <g className="rig-notes" fill="#7a8fb5">
          <ellipse cx="76" cy="31" rx="3.6" ry="2.7" transform="rotate(-18 76 31)" />
          <rect x="78.6" y="18" width="1.8" height="13" rx="0.9" />
          <path d="M80.4 18c2.8.8 4.6 2.4 5.4 5-2-2-3.8-2.9-5.4-3.1Z" />
          <ellipse cx="9" cy="25" rx="3" ry="2.2" transform="rotate(-18 9 25)" />
          <rect x="11.2" y="14.5" width="1.5" height="10.5" rx="0.75" />
          <path d="M12.7 14.5c2.3.7 3.8 2 4.5 4.1-1.7-1.6-3.1-2.4-4.5-2.6Z" />
        </g>
        <g className="rig-zzz" fill="#7a8fb5" fontWeight="800">
          <text x="78" y="26" fontSize="13">Z</text>
          <text x="87" y="16" fontSize="10">z</text>
        </g>
      </g>
    </svg>
  );
}
