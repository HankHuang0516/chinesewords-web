// 看板 #204：UI 互擋覆蓋完整驗證＋對話視窗點擊消失的接線鎖定。
// 真正的逐畫面擋點檢查由 scripts/audit-overflow.cjs 全數模式在 CI 執行
// （含 --selftest-blocker 舊擋點證明）；這裡鎖住檢查範圍與點擊消失行為不被拿掉。
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error mjs 無型別宣告檔時以 any 處理
import { DEPLOY_AUDIT_ARGS, SELFTEST_ARGS } from '../scripts/deploy-audit-ci.mjs';

const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

describe('board204 UI 互擋覆蓋＋點擊消失', () => {
  it('CI 跑全數檢查（非 --quick）且先跑舊擋點 selftest', () => {
    expect(DEPLOY_AUDIT_ARGS).toEqual(['scripts/run-overflow-audit.mjs']);
    expect(SELFTEST_ARGS).toEqual(['scripts/run-overflow-audit.mjs', '--selftest-blocker']);
    const ci = read('../scripts/deploy-audit-ci.mjs');
    expect(ci.indexOf('SELFTEST_ARGS')).toBeLessThan(ci.indexOf('DEPLOY_AUDIT_ARGS, {'));
  });

  it('audit 涵蓋 360/390/1280、elementFromPoint 互擋、圖卡與 overlay 狀態', () => {
    const audit = read('../scripts/audit-overflow.cjs');
    for (const token of [
      "['p360', 360, 640]", "['p390', 390, 844]", "['d1280', 1280, 800]",
      'elementFromPoint', '可點元素被擋', '文字被蓋', '點擊消失失敗',
      '首頁 toast', '關於 toast', '家長清除確認框', '四十星家長面板',
      '小測驗鎖住', '圖卡鎖住', '無故事書', '圖卡${gi + 1}',
      'selftest-blocker', 'totalChecks',
    ]) expect(audit).toContain(token);
  });

  it('對話視窗點擊消失：backdrop／點外／非按鈕區，不誤觸底下', () => {
    const support = read('../src/components/SupportPanel.tsx');
    expect(support).toContain('event.target === dialog.current');
    const app = read('../src/App.tsx');
    expect(app).toContain("closest?.('[data-testid=\"rest-banner\"]')");
    expect(app).toContain('event.stopPropagation()');
    const parent = read('../src/screens/Parent.tsx');
    expect(parent).toContain("closest?.('[data-confirm-box]')");
    expect(parent).toContain('data-confirm-box');
    for (const screen of ['../src/screens/Home.tsx', '../src/screens/About.tsx']) {
      expect(read(screen)).toContain('data-testid="toast"');
    }
  });
});
