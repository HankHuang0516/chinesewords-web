import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/* 看板 #153：尺寸表與共用元件（docs/UI-SPEC.md 第 1、2、6 節 A/B/H 靜態面） */
const tokens = readFileSync('src/ui/tokens.css', 'utf8');
const componentsCss = readFileSync('src/ui/components.css', 'utf8');
const componentsTsx = readFileSync('src/ui/components.tsx', 'utf8');

describe('board153 ui tokens', () => {
  it('字級 5 級＋大字表，最小 16，手機/平板兩組', () => {
    for (const v of ['--fs-xs: 16px', '--fs-sm: 18px', '--fs-md: 20px', '--fs-lg: 24px', '--fs-xl: 28px',
      '--fs-xs: 18px', '--fs-sm: 20px', '--fs-md: 24px', '--fs-lg: 28px', '--fs-xl: 34px',
      '--fs-char-48: 48px', '--fs-char-64: 64px', '--fs-char-72: 72px', '--fs-char-96: 96px']) {
      expect(tokens).toContain(v);
    }
    expect(tokens).not.toMatch(/--fs-(xs|sm|md|lg|xl): (1[0-5]|[0-9])px/);
  });

  it('間距/圓角/陰影/顏色 14 名/字體 2 種照規格', () => {
    for (const v of ['--space-4: 4px', '--space-8: 8px', '--space-12: 12px', '--space-16: 16px', '--space-24: 24px', '--space-32: 32px',
      '--radius-tag: 12px', '--radius-card: 20px', '--radius-pill: 999px', '--radius-circle: 50%',
      '--shadow-1:', '--shadow-2:', '--font-ui:', '--kai:']) {
      expect(tokens).toContain(v);
    }
    const colors = ['ink', 'ink-soft', 'primary', 'primary-ink', 'secondary', 'ok', 'warn', 'bad', 'locked', 'star', 'card', 'panel', 'bg', 'line'];
    for (const c of colors) expect(tokens).toMatch(new RegExp(`--${c}: #`));
    expect(tokens.match(/--[a-z-]+: #[0-9a-f]{6}/g)).toHaveLength(14);
  });

  it('共用元件全部帶 data-ui', () => {
    for (const name of ['IconButton', 'PrimaryButton', 'SecondaryButton', 'Chip', 'Card', 'Panel', 'Choice']) {
      expect(componentsTsx).toContain(`function ${name}`);
    }
    for (const ui of ['icon-btn', 'primary-btn', 'secondary-btn', 'chip', 'card', 'panel', 'choice']) {
      expect(componentsTsx).toContain(`data-ui="${ui}"`);
    }
  });

  it('H：components.css 受管屬性只寫 var(--…)，硬寫值 0', () => {
    const managed = /^\s*(font-size|border-radius|color|background|background-color|box-shadow|gap|padding|margin|border-color)\s*:\s*(.+);$/gm;
    for (const m of componentsCss.matchAll(managed)) {
      expect(m[2], m[0]).toMatch(/^var\(--[a-z0-9-]+\)( var\(--[a-z0-9-]+\))?$/);
    }
    expect(componentsCss).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });

  it('F：可點元件尺寸 token ≥48（chip 依看板 #295 取 56）', () => {
    expect(tokens).toContain('--size-icon-btn: 56px');
    expect(tokens).toContain('--size-btn-h: 56px');
    expect(tokens).toContain('--size-chip-h: 56px');
  });

  it('UI-SPEC 在 repo、AGENTS.md 已加句、展示入口存在', () => {
    expect(readFileSync('docs/UI-SPEC.md', 'utf8')).toContain('## 6. 驗證標準');
    expect(readFileSync('AGENTS.md', 'utf8')).toContain('改畫面先讀 `docs/UI-SPEC.md`，只用 tokens 和共用元件');
    expect(readFileSync('src/App.tsx', 'utf8')).toContain("'ui-showcase'");
    expect(readFileSync('src/main.tsx', 'utf8')).toContain("import './ui/tokens.css';");
  });
});
