import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
const id='bpmf-01';
const valid=()=>JSON.parse(readFileSync(`public/content/${id}.json`,'utf8'));
afterEach(()=>vi.unstubAllGlobals());
async function fixture(first:unknown){
  vi.resetModules();
  const correct=valid();
  const fetcher=vi.fn()
    .mockResolvedValueOnce(new Response(JSON.stringify(first),{status:200}))
    .mockResolvedValueOnce(new Response(JSON.stringify(correct),{status:200}));
  vi.stubGlobal('fetch',fetcher);
  return {...(await import('../src/data/load')),fetcher,correct};
}
test('合法空其他讀音陣列以及老師朗讀文字保留並快取',async()=>{
  const good=valid();expect(good.chars[0].otherReadings).toEqual([]);
  const {loadLesson,fetcher}=await fixture(good);
  expect(await loadLesson(id)).toEqual(good);
  expect(await loadLesson(id)).toEqual(good);
  expect(fetcher).toHaveBeenCalledTimes(1);
});
test('合法其他讀音與詞語陣列不被丟棄',async()=>{
  const good=valid();good.chars[0].otherReadings=[['ㄅ', ['爸爸']],['ㄆ',[]]];
  const {loadLesson}=await fixture(good);
  expect(await loadLesson(id)).toEqual(good);
});
test('現有37張注音字卡均可載入',async()=>{
  const files=readdirSync('public/content').filter(f=>/^bpmf-\d+\.json$/.test(f));
  vi.resetModules();vi.stubGlobal('fetch',vi.fn(async(url:string)=>new Response(readFileSync('public/content/'+url.split('/').pop(),'utf8'))));
  const {loadLesson}=await import('../src/data/load');
  let count=0;for(const file of files){const lesson=await loadLesson(file.replace('.json',''));count+=lesson.chars.length;}
  expect(count).toBe(37);
});
test.each([
 ['缺朗讀文字',(c:any)=>{delete c.say;}],
 ['null朗讀文字',(c:any)=>{c.say=null;}],
 ['非字串朗讀文字',(c:any)=>{c.say=42;}],
 ['空朗讀文字',(c:any)=>{c.say=' ';}],
 ['缺其他讀音',(c:any)=>{delete c.otherReadings;}],
 ['null其他讀音',(c:any)=>{c.otherReadings=null;}],
 ['非陣列其他讀音',(c:any)=>{c.otherReadings={};}],
 ['其他讀音列null',(c:any)=>{c.otherReadings=[null];}],
 ['其他讀音列不是一組',(c:any)=>{c.otherReadings=['ㄅ'];}],
 ['其他讀音缺例詞欄',(c:any)=>{c.otherReadings=[['ㄅ']];}],
 ['讀音不是字串',(c:any)=>{c.otherReadings=[[1,[]]];}],
 ['例詞欄null',(c:any)=>{c.otherReadings=[['ㄅ',null]];}],
 ['例詞欄非陣列',(c:any)=>{c.otherReadings=[['ㄅ','爸爸']];}],
 ['例詞不是字串',(c:any)=>{c.otherReadings=[['ㄅ',[null]]];}],
])('筆順朗讀資料%s不入快取且重進恢復',async(_name,damage)=>{
 const broken=valid();damage(broken.chars[0]);
 const {loadLesson,fetcher,correct}=await fixture(broken);
 await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
 expect(await loadLesson(id)).toEqual(correct);
 expect(fetcher).toHaveBeenCalledTimes(2);
});
