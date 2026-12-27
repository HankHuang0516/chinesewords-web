import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
vi.mock('../src/media/shared-media', () => ({ loadLessonMedia: vi.fn().mockResolvedValue(undefined) }));
const id = 'k1-01';
const valid = () => JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
afterEach(() => vi.unstubAllGlobals());
async function fixture(first: unknown) {
  vi.resetModules();
  const good = valid(); let requests = 0;
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url.endsWith(`/${id}.json`)) return new Response(JSON.stringify(++requests === 1 ? first : good), { status: 200 });
    if (url.includes('quiz-bank-222-')) return new Response('{}', { status: 200 });
    throw new Error('unexpected fixture URL');
  }));
  return { ...(await import('../src/data/load')), requests: () => requests, good };
}
test('正常拼句資料保留、同課快取共用', async () => {
  const { loadLesson, requests, good } = await fixture(valid());
  const value = await loadLesson(id);
  expect(value.chars[0].sentences).toEqual(good.chars[0].sentences);
  expect(await loadLesson(id)).toBe(value); expect(requests()).toBe(1);
});
test('合法沒有拼句的卡片仍能載入', async () => {
  const d = valid(); d.chars[0].sentences = [];
  const { loadLesson } = await fixture(d);
  expect((await loadLesson(id)).chars[0].sentences).toEqual([]);
});
test.each([
  ['缺拼句文字', (s: any) => { delete s.text; }],
  ['null拼句文字', (s: any) => { s.text = null; }],
  ['非字串拼句文字', (s: any) => { s.text = {}; }],
  ['空拼句文字', (s: any) => { s.text = ' '; s.ruby = [{ c: ' ', z: 'ㄚ' }]; }],
  ['句子與字卡不一致', (s: any) => { s.ruby[0].c = '右'; }],
  ['句子與字卡順序不一致', (s: any) => { [s.ruby[0], s.ruby[1]] = [s.ruby[1], s.ruby[0]]; }],
  ['空字卡列表', (s: any) => { s.ruby = []; }],
  ['只有標點沒有可拼字卡', (s: any) => { s.text = '。'; s.ruby = [{ c: '。', z: null }]; }],
])('國小%s不入快取，重進恢復', async (_name, damage) => {
  const broken = valid(); damage(broken.chars[0].sentences[0]);
  const { loadLesson, requests, good } = await fixture(broken);
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect((await loadLesson(id)).chars[0].sentences).toEqual(good.chars[0].sentences);
  expect(requests()).toBe(2);
});
test('全量現行拼句文字和字卡逐字相同且有可操作格位', () => {
  let cards = 0, sentences = 0;
  for (const f of readdirSync('public/content').filter(f => f.endsWith('.json'))) {
    const d = JSON.parse(readFileSync('public/content/' + f, 'utf8'));
    if (!Array.isArray(d.chars)) continue;
    for (const char of d.chars) {cards++; for (const item of char.sentences) {
      sentences++; expect(typeof item.text).toBe('string'); expect(item.text.trim()).not.toBe('');
      expect(item.ruby.map((r: any) => r.c).join('')).toBe(item.text);
      expect(item.ruby.some((r: any) => r.z !== null || /[\u4e00-\u9fff]/.test(r.c))).toBe(true);
    }}
  }
  expect(cards).toBeGreaterThan(0); expect(sentences).toBeGreaterThan(0);
  console.log(`已核對生字卡 ${cards} 張，拼句 ${sentences} 筆`);
});
