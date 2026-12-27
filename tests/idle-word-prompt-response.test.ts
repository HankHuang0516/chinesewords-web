import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
vi.mock('../src/media/shared-media', () => ({ loadLessonMedia: vi.fn().mockResolvedValue(undefined) }));
const id='k1-01';
const valid=()=>JSON.parse(readFileSync(`public/content/${id}.json`,'utf8'));
afterEach(()=>vi.unstubAllGlobals());
async function fixture(first:unknown) {
  vi.resetModules();
  const good=valid(); let requests=0;
  vi.stubGlobal('fetch',vi.fn(async(url:string)=>{
    if(url.endsWith(`/${id}.json`))return new Response(JSON.stringify(++requests===1?first:good),{status:200});
    if(url.includes('quiz-bank-222-'))return new Response('{}',{status:200});
    throw new Error('unexpected fixture URL');
  }));
  return {...(await import('../src/data/load')),requests:()=>requests,good};
}
test('完整拼詞文字、字卡及讀音保留並快取',async()=>{
  const {loadLesson,requests,good}=await fixture(valid());
  const value=await loadLesson(id);
  expect(value.chars[0].words).toEqual(good.chars[0].words);
  expect(await loadLesson(id)).toBe(value);expect(requests()).toBe(1);
});
test('合法空拼詞清單及同一字不同讀音維持相容',async()=>{
  const lesson=valid();lesson.chars[0].words=[];lesson.chars[1].words[0].ruby[0].z=null;
  const {loadLesson}=await fixture(lesson);
  const result=await loadLesson(id);
  expect(result.chars[0].words).toEqual([]);
  expect(result.chars[1].words[0].ruby[0].z).toBeNull();
});
test.each([
 ['缺拼詞文字',(w:any)=>{delete w.w;}],
 ['null拼詞文字',(w:any)=>{w.w=null;}],
 ['非字串拼詞文字',(w:any)=>{w.w={};}],
 ['空拼詞文字',(w:any)=>{w.w=' ';w.ruby=[{c:' ',z:null}];}],
 ['字卡文字與題目不同',(w:any)=>{w.ruby[0].c='右';}],
 ['字卡順序與題目不同',(w:any)=>{w.ruby.reverse();}],
 ['空字卡',(w:any)=>{w.ruby=[];}],
])('國小%s不入快取，重進恢復',async(_name,damage)=>{
  const broken=valid();damage(broken.chars[0].words[0]);
  const {loadLesson,requests,good}=await fixture(broken);
  await expect(loadLesson(id)).rejects.toThrow('LESSON_RESPONSE_INVALID');
  expect((await loadLesson(id)).chars[0].words).toEqual(good.chars[0].words);
  expect(requests()).toBe(2);
});
test('現有全部教材拼詞文字和字卡逐字相同',()=>{
 let cards=0,words=0;
 for(const f of readdirSync('public/content').filter(f=>f.endsWith('.json'))){
  const data=JSON.parse(readFileSync('public/content/'+f,'utf8'));
  if(!Array.isArray(data.chars))continue;
  for(const char of data.chars){cards++;for(const word of char.words){words++;expect(typeof word.w).toBe('string');expect(word.w.trim()).not.toBe('');expect(word.ruby.map((r:any)=>r.c).join('')).toBe(word.w);}}
 }
 expect(cards).toBeGreaterThan(0);expect(words).toBeGreaterThan(0);
 console.log('已核對生字卡 '+cards+' 張，拼詞 '+words+' 筆');
});
