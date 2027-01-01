import { describe, expect, it } from 'vitest';
import { isQaMode, isQaSearch, parseBuildInfo, storageKey } from '../src/support/qa-mode';

describe('QA 模式參數解析（#90）', () => {
  it('qa=1 是 QA 模式', () => {
    expect(isQaSearch('?qa=1')).toBe(true);
    expect(isQaSearch('?foo=bar&qa=1')).toBe(true);
    expect(isQaSearch('qa=1')).toBe(true);
  });

  it('沒有 qa=1 不是 QA 模式', () => {
    expect(isQaSearch('')).toBe(false);
    expect(isQaSearch('?')).toBe(false);
    expect(isQaSearch('?qa=0')).toBe(false);
    expect(isQaSearch('?qa=true')).toBe(false);
    expect(isQaSearch('?xqa=1')).toBe(false);
  });

  it('測試環境（無 location）不是 QA 模式', () => {
    expect(isQaMode()).toBe(false);
  });
});

describe('QA 存檔隔離 key（#90）', () => {
  it('正式模式 key 與舊版逐字相同，舊存檔不壞', () => {
    expect(storageKey('chinesewords-progress', false)).toBe('chinesewords-progress');
    expect(storageKey('chinesewords-settings', false)).toBe('chinesewords-settings');
    expect(storageKey('chinesewords-voice-note-seen', false)).toBe(
      'chinesewords-voice-note-seen',
    );
  });

  it('QA 模式 key 加 -qa 後綴，與正式存檔隔離', () => {
    expect(storageKey('chinesewords-progress', true)).toBe('chinesewords-progress-qa');
    expect(storageKey('chinesewords-settings', true)).toBe('chinesewords-settings-qa');
    expect(storageKey('chinesewords-voice-note-seen', true)).toBe(
      'chinesewords-voice-note-seen-qa',
    );
  });
});

describe('BUILD.txt 解析（QA 徽章版本顯示）', () => {
  it('正式站格式', () => {
    // 固定時鐘（看板卡1584）：built 日期只是 BUILD.txt 解析樣本，不跟今天比對。
    expect(
      parseBuildInfo('source: chinesewords-web art/b-impl f2e85f2a7\nbuilt: 2026-12-16 19:30 +0800\n'),
    ).toEqual({ hash: 'f2e85f2a7', builtAt: '2026-12-16 19:30 +0800' });
  });

  it('讀不到或格式不符回 null，不報錯', () => {
    expect(parseBuildInfo('')).toEqual({ hash: null, builtAt: null });
    expect(parseBuildInfo('<html>404</html>')).toEqual({ hash: null, builtAt: null });
  });
});
