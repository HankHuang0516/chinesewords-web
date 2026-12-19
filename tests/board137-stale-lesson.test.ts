import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

// 看板 #137 / Dot #37：上一課教材晚回 404 不蓋已開啟的下一課。
describe('看板 #137 舊課晚回錯誤失效', () => {
  it('lesson load effect 只讓已清理的錯誤回呼失效', () => {
    const app = read('../src/App.tsx');
    expect(app).toContain('let stale = false;');
    expect(app).toContain('return () => { stale = true; };');
    expect(app).toContain("if (!stale) { console.error(e); setError('load-failed'); }");
    // 成功仍按課號進快取，不取消另一課。
    expect(app).toContain('setLessons((prev) => ({ ...prev, [l.id]: l }))');
  });

  it('loadLesson 快取按課號、404 不重試、503 仍自動重取', () => {
    const load = read('../src/data/load.ts');
    expect(load).toContain('lessons.get(id)');
    expect(load).toContain('e.status === 404');
    expect(load).toContain('RETRY_DELAYS_MS = [1000, 2000, 4000, 8000]');
  });
});
