import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
vi.mock('../src/media/shared-media', () => ({ loadLessonMedia: vi.fn().mockResolvedValue(undefined) }));
const id='k1-01';
const valid=()=>JSON.parse(readFileSync(`public/content/${id}.json`,'utf8'));
afterEach(()=>vi.unstubAllGlobals());
async function fixture(first:unknown){
 vi.resetModules();
 const correct=valid();let count=0;
 const fetcher=vi.fn(async(url:string)=>{
  if(url.endsWith(`/${id}.json`))return new Response(JSON.stringify(++count===1?first:correct),{status:200});
  if(url.includes('quiz-bank-222-'))return new Response('{}',{status:200});
  throw new Error('unexpected fixture URL');
 });
 vi.stubGlobal('fetch',fetcher);
 return {...(await import('../src/data/load')),requests:()=>count,correct};
}
test('合法國小筆順資料維持原筆畫中線且快取一次',async()=>{
 const {loadLesson,requests,correct}=await fixture(valid());
 const lesson=await loadLesson(id);
 expect(lesson.chars[0].hanziWriter).toEqual(correct.chars[0].hanziWriter);
 expect(await loadLesson(id)).toBe(lesson);
 expect(requests()).toBe(1);
});
test.each([
 ['缺筆順物件',(c:any)=>{delete c.hanziWriter;}],
 ['null筆順物件',(c:any)=>{c.hanziWriter=null;}],
 ['缺筆畫',(c:any)=>{delete c.hanziWriter.strokes;}],
 ['非陣列筆畫',(c:any)=>{c.hanziWriter.strokes={};}],
 ['空筆畫',(c:any)=>{c.hanziWriter.strokes=[];c.hanziWriter.medians=[];c.strokeCount=0;}],
 ['筆畫不是字串',(c:any)=>{c.hanziWriter.strokes[0]=null;}],
 ['空筆畫路徑',(c:any)=>{c.hanziWriter.strokes[0]=' ';}],
 ['缺中線',(c:any)=>{delete c.hanziWriter.medians;}],
 ['null中線',(c:any)=>{c.hanziWriter.medians=null;}],
 ['中線數不符',(c:any)=>{c.hanziWriter.medians=[];}],
 ['筆畫數不符',(c:any)=>{c.strokeCount++;}],
 ['無效筆畫數',(c:any)=>{c.strokeCount=String(c.strokeCount);}],
 ['中線非陣列',(c:any)=>{c.hanziWriter.medians[0]=null;}],
 ['中線不足兩點',(c:any)=>{c.hanziWriter.medians[0]=[[1,2]];}],
 ['中線座標null',(c:any)=>{c.hanziWriter.medians[0][0]=null;}],
 ['中線座標不足兩維',(c:any)=>{c.hanziWriter.medians[0][0]=[1];}],
 ['中線座標非數字',(c:any)=>{c.hanziWriter.medians[0][0]=['1',2];}],
 ['中線所有點相同',(c:any)=>{c.hanziWriter.medians[0]=[[1,2],[1,2]];}],
])('國小筆順HTTP200%s不入快取且重進恢復',async(_name,damage)=>{
 const broken=valid();damage(broken.chars[0]);
 const {loadLesson,requests,correct}=await fixture(broken);
 await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
 const recovered=await loadLesson(id);
 expect(recovered.chars[0].hanziWriter).toEqual(correct.chars[0].hanziWriter);
 expect(requests()).toBe(2);
});
