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
test('現行全部故事頁完整，原文和畫面逐字一致', () => {
  let lessons = 0, pages = 0;
  for (const f of readdirSync('public/content').filter(f => f.endsWith('.json'))) {
    const d = JSON.parse(readFileSync('public/content/' + f, 'utf8'));
    if (!Array.isArray(d.chars)) continue;
    lessons++;
    expect(typeof d.story.title).toBe('string');
    expect(d.story.title.trim()).not.toBe('');
    expect(d.story.pages.length).toBeGreaterThan(0);
    for (const page of d.story.pages) {
      pages++; expect(typeof page.text).toBe('string'); expect(page.text.trim()).not.toBe('');
      expect(page.ruby.map((r:any)=>r.c).join('')).toBe(page.text);
    }
  }
  expect(lessons).toBeGreaterThan(0); expect(pages).toBeGreaterThan(0);
  console.log(`已核對故事 ${lessons} 課，${pages} 頁`);
});
test('正常故事資料保留且同課共用快取',async()=>{
  const {loadLesson,requests,good}=await fixture(valid());
  const lesson=await loadLesson(id);
  expect(lesson.story).toEqual(good.story);
  expect(await loadLesson(id)).toBe(lesson);
  expect(requests()).toBe(1);
});
test.each([
  ['缺故事', (d:any)=>{delete d.story;}],
  ['缺故事頁陣列', (d:any)=>{delete d.story.pages;}],
  ['空故事頁', (d:any)=>{d.story.pages=[];}],
  ['缺故事標題', (d:any)=>{delete d.story.title;}],
  ['空故事標題', (d:any)=>{d.story.title=' ';}],
  ['空故事文字', (d:any)=>{d.story.pages[0].text=''; d.story.pages[0].ruby=[];}],
  ['缺故事文字', (d:any)=>{delete d.story.pages[0].text;}],
  ['缺顯示字卡', (d:any)=>{delete d.story.pages[0].ruby;}],
  ['空顯示字卡', (d:any)=>{d.story.pages[0].ruby=[];}],
  ['故事文字和朗讀不一致', (d:any)=>{d.story.pages[0].ruby[0].c='右';}],
  ['故事文字順序不同', (d:any)=>{const r=d.story.pages[0].ruby;[r[0],r[2]]=[r[2],r[0]];}],
])('200回應%s不應卡在故事書且重進可恢復',async (_name,damage)=>{
  const broken=valid();damage(broken);
  const {loadLesson,requests,good}=await fixture(broken);
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect((await loadLesson(id)).story).toEqual(good.story);
  expect(requests()).toBe(2);
});
