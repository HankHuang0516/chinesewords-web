// 看板 #203：全畫面互擋稽核分類規則 + 舊擋點 regression fixture + CI 接線。
// 舊擋點資料（修復前盤點樣本）放進分類器必須判出真擋點，證明稽核會失敗、
// 不會被豁免規則掩蓋；豁免樣本必須附理由（modal 遮罩 / transient
// pointer-events:none / 透明容器文字可見 / overflow 裁切）。
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error mjs 無型別宣告檔時以 any 處理
import { classifyFinding, classifyFindings } from '../scripts/audit-overlap-lib.mjs';
// @ts-expect-error mjs 無型別宣告檔時以 any 處理
import { OVERLAP_AUDIT_ARGS, shouldRunDeployAudit } from '../scripts/deploy-audit-ci.mjs';

const fixture = JSON.parse(
  readFileSync(new URL('../scripts/audit-overlap-fixture.json', import.meta.url), 'utf8'),
);
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

describe('board203 互擋稽核分類', () => {
  it('舊擋點 fixture 逐筆判讀正確，真擋點數 > 0（稽核會失敗）', () => {
    for (const f of fixture.findings) {
      const c = classifyFinding(f, { overlayVerified: fixture.overlayVerified });
      if (f.expected === 'real') {
        expect(c.real, `${f.state} ${f.kind} ${f.victim} <- ${f.blocker}`).toBe(true);
      } else {
        expect(c.real, `${f.state} ${f.kind}`).toBe(false);
        expect(`exempt:${c.reason}`).toBe(f.expected);
      }
    }
    const { real } = classifyFindings(fixture.findings, {
      overlayVerified: fixture.overlayVerified,
    });
    expect(real.length).toBeGreaterThanOrEqual(14);
  });

  it('overlay 蓋底層只有點外消失檢查通過才豁免，否則真擋點', () => {
    const toast = fixture.findings.find((f: { state: string }) => f.state === 'about-toast');
    expect(classifyFinding(toast, { overlayVerified: false }).real).toBe(true);
    const ok = classifyFinding(toast, { overlayVerified: true });
    expect(ok.real).toBe(false);
    expect(ok.reason).toContain('dismissible-overlay');
  });

  it('透明容器若有視覺子元素蓋住文字（夥伴圖蓋標題）不豁免', () => {
    const companion = fixture.findings.find(
      (f: { blocker: string }) => f.blocker.includes('companion-figure'),
    );
    expect(classifyFinding(companion, { overlayVerified: true }).real).toBe(true);
  });

  it('transient 若 pointer-events 不是 none 不豁免', () => {
    const burst = {
      kind: 'decor-over-text',
      victimMeta: {},
      blockerMeta: { transient: true, peNone: false },
    };
    expect(classifyFinding(burst, { overlayVerified: true }).real).toBe(true);
  });

  it('overlay 內部只有 backdrop 相關重疊豁免，非 backdrop 真互擋不豁免', () => {
    const backdropPair = {
      kind: 'click-center-blocked',
      victimMeta: { overlay: 'qa-jump-menu' },
      blockerMeta: { overlay: 'qa-jump-menu', backdrop: true },
    };
    expect(classifyFinding(backdropPair, { overlayVerified: true }).real).toBe(false);
    expect(classifyFinding(backdropPair, { overlayVerified: false }).real).toBe(true);
    const internal = {
      kind: 'click-center-blocked',
      victimMeta: { overlay: 'qa-jump-menu' },
      blockerMeta: { overlay: 'qa-jump-menu' },
    };
    expect(classifyFinding(internal, { overlayVerified: true }).real).toBe(true);
  });

  it('逐 overlay 豁免：單一 overlay 點外失敗不連坐其他 overlay', () => {
    const qa = {
      kind: 'click-center-blocked',
      victimMeta: {},
      blockerMeta: { overlay: 'qa-jump-menu' },
    };
    const rest = {
      kind: 'click-center-blocked',
      victimMeta: {},
      blockerMeta: { overlay: 'rest-reminder' },
    };
    const by = { 'qa-jump-menu': false, 'rest-reminder': true };
    expect(classifyFinding(qa, { overlayVerified: by }).real).toBe(true);
    expect(classifyFinding(rest, { overlayVerified: by }).real).toBe(false);
  });

  it('toast 被裝飾圖壓（pointer-events:none 在最上層）豁免；pe-none 提示在圖上方豁免、無證據不豁免', () => {
    const toastVictim = {
      kind: 'decor-over-text',
      victimMeta: { overlay: 'toast', peNone: true },
      blockerMeta: {},
    };
    expect(classifyFinding(toastVictim, { overlayVerified: true }).real).toBe(false);
    const pillOnTop = {
      kind: 'text-covered',
      victimMeta: { peNone: true, aboveBlocker: true },
      blockerMeta: {},
    };
    expect(classifyFinding(pillOnTop, { overlayVerified: true }).real).toBe(false);
    const pillNoEvidence = {
      kind: 'text-covered',
      victimMeta: { peNone: true },
      blockerMeta: {},
    };
    expect(classifyFinding(pillNoEvidence, { overlayVerified: true }).real).toBe(true);
  });

  it('看板 #824：overlay 內 victim 被底層 decor 幾何重疊，點外檢查通過才豁免', () => {
    const qaButton = {
      kind: 'decor-over-clickable',
      victimMeta: { overlay: 'qa-jump-menu' },
      blockerMeta: { peNone: true },
    };
    const ok = classifyFinding(qaButton, { overlayVerified: { 'qa-jump-menu': true } });
    expect(ok.real).toBe(false);
    expect(ok.reason).toBe('dismissible-overlay:qa-jump-menu');
    // 點外消失檢查沒過：不豁免（不放寬）。
    expect(classifyFinding(qaButton, { overlayVerified: { 'qa-jump-menu': false } }).real).toBe(true);
    // 實際命中檢查（click-center）不因 victim 在 overlay 內豁免。
    const hit = { ...qaButton, kind: 'click-center-blocked' };
    expect(classifyFinding(hit, { overlayVerified: true }).real).toBe(true);
    // victim 不在 overlay 內：底層 decor 蓋住仍是真擋點。
    const plain = { kind: 'decor-over-text', victimMeta: {}, blockerMeta: { peNone: true } };
    expect(classifyFinding(plain, { overlayVerified: true }).real).toBe(true);
  });

  it('全數互擋稽核接進部署快檢（#288：合併進長期分支才跑，PR 不跑）', () => {
    expect(pkg.scripts['audit:overlap']).toBe('node scripts/run-overlap-audit.mjs');
    expect(OVERLAP_AUDIT_ARGS).toEqual(['scripts/run-overlap-audit.mjs']);
    expect(pkg.scripts.test).not.toContain('deploy-audit-ci'); // #288：快檢只在 push job 跑
    expect(pkg.scripts['test:full']).toContain('node scripts/deploy-audit-ci.mjs');
    expect(shouldRunDeployAudit({ CI: 'true', GITHUB_EVENT_NAME: 'push' })).toBe(true);
    expect(shouldRunDeployAudit({ CI: 'true', GITHUB_EVENT_NAME: 'pull_request' })).toBe(false);
  });
});
