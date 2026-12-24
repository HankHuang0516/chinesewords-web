import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/* 看板 #157：拼句/完成/故事書/獎盃/彈窗/慶祝改 tokens 與共用元件
   （docs/UI-SPEC.md 第 1、2、6 節 H 負責檔 = 0） */
const RESPONSIBLE_CSS = [
  'src/screens/clay-r4-sentence.css',
  'src/screens/clay-r2-complete.css',
  'src/screens/r3-story.css',
  'src/components/celebration.css',
  'src/components/clay-panel.css',
];
const HARDCODED_PROPS = [
  'font-size', 'border-radius', 'color', 'background', 'background-color',
  'box-shadow', 'gap', 'row-gap', 'column-gap',
  'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
];

function hardcoded(css: string): string[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const bad: string[] = [];
  for (const m of text.matchAll(/([a-z-]+)\s*:\s*([^;{}]+)[;}]/gi)) {
    if (!HARDCODED_PROPS.includes(m[1].toLowerCase())) continue;
    const value = m[2].trim().replace(/\s*!important$/, '');
    if (/^(var\(|none|inherit|initial|unset|transparent|currentcolor|0(px|em|rem|%)?|auto|normal)(\s|;|$)/i.test(value)) continue;
    if (/^(var\([^)]*\)\s*)+$/.test(value)) continue;
    bad.push(`${m[1]}: ${value}`);
  }
  return bad;
}

describe('board157 ui tokens', () => {
  it('H：負責 CSS 硬寫值 = 0（只寫 var(--…)）', () => {
    for (const f of RESPONSIBLE_CSS) {
      expect(hardcoded(readFileSync(f, 'utf8')), f).toEqual([]);
    }
  });

  it('負責 CSS 不留 hex 顏色（顏色只用 14 名 tokens）', () => {
    for (const f of RESPONSIBLE_CSS) {
      const css = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      expect(css.match(/#[0-9a-f]{3,8}\b/gi) ?? [], f).toEqual([]);
    }
  });

  it('故事書/完成/獎盃用共用元件（IconButton/PrimaryButton/SecondaryButton）', () => {
    const story = readFileSync('src/screens/Storybook.tsx', 'utf8');
    expect(story).toContain("from '../ui/components'");
    for (const name of ['<IconButton', '<PrimaryButton', '<SecondaryButton']) {
      expect(story).toContain(name);
    }
    // 故事字照大字表（文字搬到 StoryText，12/25）
    expect(story).toContain('<StoryText');
    expect(readFileSync('src/components/StoryText.tsx', 'utf8')).toContain('size={48}');
  });

  it('拼句用共用元件（Chip/PrimaryButton/IconButton），不動筆順/拼詞', () => {
    const flow = readFileSync('src/screens/CharFlow.tsx', 'utf8');
    expect(flow).toContain("from '../ui/components'");
    expect(flow).toContain('<Chip className="chip-btn" data-testid="btn-prompt-replay"');
    expect(flow).toContain('data-testid="btn-scatter"');
    expect(flow).toContain("step === 'sentence' ? (");
  });

  it('心用完/鎖住彈窗用共用元件與 Panel（data-ui）', () => {
    const quiz = readFileSync('src/screens/Quiz.tsx', 'utf8');
    expect(quiz).toContain('<PrimaryButton autoFocus');
    expect(quiz).toContain('<SecondaryButton');
    const app = readFileSync('src/App.tsx', 'utf8');
    expect(app.match(/<PrimaryButton className="big-btn big-btn-primary" onClick=\{\(\) => goBack\(\{ name: 'map'/g)).toHaveLength(3); // #637 新增題庫挑戰鎖住彈窗，共 3 個（小測驗/故事/題庫）
    const panel = readFileSync('src/components/ClayPanel.tsx', 'utf8');
    expect(panel).toContain('<Panel className="clay-panel"');
  });
});
