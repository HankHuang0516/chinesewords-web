import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
const id = 'bpmf-01';
const fixture = () => JSON.parse(readFileSync(`public/content/${id}.json`, 'utf8'));
const story = (): any => ({title:'測試故事',pages:[{text:'甲',ruby:[{c:'甲',z:'ㄐㄧㄚˇ'}]}]});
afterEach(() => vi.unstubAllGlobals());
async function loader(first: unknown, second = fixture()) {
  vi.resetModules();
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify(first), {status:200}))
    .mockResolvedValueOnce(new Response(JSON.stringify(second), {status:200}));
  vi.stubGlobal('fetch',fetcher);
  return {...await import('../src/data/load'),fetcher,second};
}
test('現行十課空故事佔位均可載入，合法空陣列不是錯誤', async ()=>{
  vi.resetModules();
  vi.stubGlobal('fetch',vi.fn(async (url:string)=>new Response(readFileSync('public/content/'+url.split('/').pop(),'utf8'))));
  const {loadLesson}=await import('../src/data/load');
  const files=readdirSync('public/content').filter(f=>/^bpmf-\d+\.json$/.test(f));
  expect(files).toHaveLength(10);
  for (const f of files) expect((await loadLesson(f.replace('.json',''))).story.pages).toEqual([]);
});
test('完整故事與合法空注音可載入且快取',async()=>{
 const d=fixture(); d.story=story(); d.story.pages[0].ruby.push({c:'。',z:null});
 const {loadLesson,fetcher}=await loader(d);
 expect(await loadLesson(id)).toEqual(d);
 expect(await loadLesson(id)).toEqual(d);
 expect(fetcher).toHaveBeenCalledTimes(1);
});
test.each([undefined,null])('舊資料沒有故事 %j 保留既有空態',async value=>{
 const d=fixture(); d.story=value;
 const {loadLesson,fetcher}=await loader(d);
 expect((await loadLesson(id)).story).toBe(value);
 expect(fetcher).toHaveBeenCalledTimes(1);
});
test.each([
 ['pages 字串', (s:any)=>{s.pages='錯型';}],
 ['null page', (s:any)=>{s.pages=[null];}],
 ['缺 text', (s:any)=>{delete s.pages[0].text;}],
 ['空白 text', (s:any)=>{s.pages[0].text='  ';}],
 ['錯型 text', (s:any)=>{s.pages[0].text={};}],
 ['空 ruby', (s:any)=>{s.pages[0].ruby=[];}],
 ['缺 ruby', (s:any)=>{delete s.pages[0].ruby;}],
 ['錯型 ruby 物件', (s:any)=>{s.pages[0].ruby={};}],
 ['null ruby 逐字', (s:any)=>{s.pages[0].ruby=[null];}],
 ['錯型 ruby 字', (s:any)=>{s.pages[0].ruby[0].c={};}],
 ['錯型 ruby 注音', (s:any)=>{s.pages[0].ruby[0].z=42;}],
 ['錯型標題', (s:any)=>{s.title={};}],
])('故事 %s 不進教材快取，重新載入正確回應',async(_label,damage)=>{
  const bad=fixture(); bad.story=story(); damage(bad.story);
  const {loadLesson,fetcher,second}=await loader(bad);
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect(await loadLesson(id)).toEqual(second);
  expect(await loadLesson(id)).toEqual(second);
  expect(fetcher).toHaveBeenCalledTimes(2);
});
