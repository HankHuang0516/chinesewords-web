import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
const id = 'bpmf-01';
const valid = () => JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
afterEach(() => vi.unstubAllGlobals());

async function fixture(first: unknown) {
  vi.resetModules();
  const correct = valid();
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify(first), { status: 200 }))
    .mockResolvedValueOnce(new Response(JSON.stringify(correct), { status: 200 }));
  vi.stubGlobal('fetch', fetcher);
  return { ...(await import('../src/data/load')), fetcher, correct };
}
const word = () => ({ w: '爸爸', ruby: [{ c: '爸', z: 'ㄅㄚˋ' }, { c: '爸', z: null }] });
const sentence = () => ({ text: '爸爸。', ruby: [...word().ruby, { c: '。', z: null }], pic: '', art: '', unlearned: [] });
test('既有空拼詞句陣列與合法巢狀結構可載入快取', async () => {
  const good = valid();
  expect(good.chars[0].words).toEqual([]);
  expect(good.chars[0].sentences).toEqual([]);
  good.chars[1].words = [word()];
  good.chars[1].sentences = [sentence()];
  const { loadLesson, fetcher } = await fixture(good);
  expect(await loadLesson(id)).toEqual(good);
  expect(await loadLesson(id)).toEqual(good);
  expect(fetcher).toHaveBeenCalledTimes(1);
});
test.each([
  ['拼詞 null 項', (d:any) => { d.chars[0].words = [null]; }],
  ['拼句 null 項', (d:any) => { d.chars[0].sentences = [null]; }],
  ['拼詞非字串 w', (d:any) => { d.chars[0].words = [{ ...word(), w: {} }]; }],
  ['拼詞非陣列 ruby', (d:any) => { d.chars[0].words = [{ ...word(), ruby: null }]; }],
  ['拼句非字串 text', (d:any) => { d.chars[0].sentences = [{ ...sentence(), text: {} }]; }],
  ['拼句非陣列 ruby', (d:any) => { d.chars[0].sentences = [{ ...sentence(), ruby: null }]; }],
  ['拼詞 ruby 錯型', (d:any) => { d.chars[0].words = [{ ...word(), ruby: [null] }]; }],
  ['拼詞 ruby 非字串 c', (d:any) => { d.chars[0].words = [{ ...word(), ruby: [{ c: {}, z: null }] }]; }],
  ['拼句 ruby 非字串 z', (d:any) => { d.chars[0].sentences = [{ ...sentence(), ruby: [{ c: '爸', z: {} }] }]; }],
  ['拼句 ruby 錯型', (d:any) => { d.chars[0].sentences = [{ ...sentence(), ruby: [null] }]; }],
] as const)('%s 不進快取，重進可恢復', async (_name, damage) => {
  const broken = valid();
  damage(broken);
  const { loadLesson, fetcher, correct } = await fixture(broken);
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect(await loadLesson(id)).toEqual(correct);
  expect(await loadLesson(id)).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
