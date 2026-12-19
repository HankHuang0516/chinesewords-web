import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FEEDBACK_MESSAGE_MAX,
  alreadySent,
  flushFeedbackQueue,
  queuedFeedbackCount,
  submitFeedback,
  validateFeedback,
  type FeedbackPayload,
} from '../src/feedback/feedback';

const payload = (over: Partial<FeedbackPayload> = {}): FeedbackPayload => ({
  app: 'chinesewords',
  category: '內容錯誤',
  message: '測試回饋',
  route: '#/parent',
  viewport: '390x844',
  website: '',
  clientId: 'fb-test-1',
  ...over,
});

const store = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
});

beforeEach(() => {
  store.clear();
  vi.restoreAllMocks();
});

describe('看板 #384 家長頁意見回饋', () => {
  it('空白與超長內容擋下，選填聯絡可空', () => {
    expect(validateFeedback('  ', '')).toBeTruthy();
    expect(validateFeedback('x'.repeat(FEEDBACK_MESSAGE_MAX + 1), '')).toBeTruthy();
    expect(validateFeedback('內容有錯', '')).toBeNull();
    expect(validateFeedback('內容有錯', 'parent@example.com')).toBeNull();
  });

  it('送出成功不進佇列，同內容短時間去重', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true })));
    await expect(submitFeedback(payload())).resolves.toBe(true);
    expect(queuedFeedbackCount()).toBe(0);
    expect(alreadySent(payload({ clientId: 'fb-test-2' }))).toBe(true);
  });

  it('送出/取消兩鈕平分 sheet 寬，不被家長頁 280px 全域規則撐溢出', () => {
    const css = readFileSync('src/components/parent-feedback.css', 'utf8');
    expect(css).toContain('#root .clay-parent .parent-feedback-actions .parent-feedback-btn');
    expect(css).toContain('width: auto !important');
    expect(css).toContain('min-width: 0 !important');
    expect(css).toContain('flex: 1 1 0 !important');
  });

  it('回饋表單欄位標籤明確允許換行，不繼承全域單行樣式', () => {
    const css = readFileSync('src/components/parent-feedback.css', 'utf8');
    expect(css).toMatch(
      /#root \.clay-parent \.parent-feedback-sheet \.parent-feedback-field\s*\{[^}]*white-space:\s*normal\s*;/,
    );
  });

  it('送出失敗保留佇列，恢復後自動送出清空', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline'); }));
    await expect(submitFeedback(payload())).resolves.toBe(false);
    expect(queuedFeedbackCount()).toBe(1);
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true })));
    await expect(flushFeedbackQueue()).resolves.toBe(0);
    expect(queuedFeedbackCount()).toBe(0);
  });
});
