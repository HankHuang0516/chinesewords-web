import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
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
test('真實注音筆順資料與快取相容', async () => {
  const good = valid();
  const {loadLesson, fetcher} = await fixture(good);
  expect(await loadLesson(id)).toEqual(good);
  expect(await loadLesson(id)).toEqual(good);
  expect(fetcher).toHaveBeenCalledTimes(1);
});
test('所有現有注音教材的筆順資料可載入', async () => {
  const files = readdirSync('public/content').filter(f => /^bpmf-\d+\.json$/.test(f));
  vi.resetModules();
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(readFileSync('public/content/' + url.split('/').pop(), 'utf8'))));
  const {loadLesson} = await import('../src/data/load');
  let count=0;
  for (const f of files) { const l=await loadLesson(f.replace('.json','')); count+=l.chars.length; }
  expect(count).toBe(37);
});
test.each([
  ['缺筆順物件', (c:any)=>{delete c.hanziWriter;}],
  ['null 筆順物件', (c:any)=>{c.hanziWriter=null;}],
  ['缺筆畫', (c:any)=>{delete c.hanziWriter.strokes;}],
  ['非陣列筆畫', (c:any)=>{c.hanziWriter.strokes={};}],
  ['空筆畫', (c:any)=>{c.hanziWriter.strokes=[];c.hanziWriter.medians=[];c.strokeCount=0;}],
  ['筆畫不是路徑', (c:any)=>{c.hanziWriter.strokes[0]=null;}],
  ['空筆畫路徑', (c:any)=>{c.hanziWriter.strokes[0]=' ';}],
  ['缺中線', (c:any)=>{delete c.hanziWriter.medians;}],
  ['null 中線', (c:any)=>{c.hanziWriter.medians=null;}],
  ['中線數不符', (c:any)=>{c.hanziWriter.medians=[];}],
  ['筆畫數不符', (c:any)=>{c.strokeCount++;}],
  ['無效筆畫數', (c:any)=>{c.strokeCount='1';}],
  ['中線不是陣列', (c:any)=>{c.hanziWriter.medians[0]=null;}],
  ['中線不足兩點', (c:any)=>{c.hanziWriter.medians[0]=[[1,2]];}],
  ['中線座標空值', (c:any)=>{c.hanziWriter.medians[0][0]=null;}],
  ['中線座標不足兩維', (c:any)=>{c.hanziWriter.medians[0][0]=[1];}],
  ['中線座標不是數字', (c:any)=>{c.hanziWriter.medians[0][0]=['1',2];}],
])('生字卡%s不可快取，下一次載入恢復', async (_name,damage) => {
  const broken=valid(); damage(broken.chars[0]);
  const {loadLesson,fetcher,correct}=await fixture(broken);
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect(await loadLesson(id)).toEqual(correct);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
