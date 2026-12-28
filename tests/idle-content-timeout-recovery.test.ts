import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
const data=(id:string)=>JSON.parse(readFileSync('public/content/'+id+'.json','utf8'));
const json=(v:unknown)=>new Response(JSON.stringify(v));
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();vi.resetModules()});
for(const id of ['index','k1-01','quiz-bank-222-a'])for(const body of [false,true]){
 test(`教材 ${id} ${body?'JSON本文':'HTTP'}停住逾時自動重抓，重進不留壞快取`,async()=>{
  vi.resetModules();
  const good=data(id==='quiz-bank-222-a'?'k1-01':id);let count=0;let signal:AbortSignal|undefined,finishLate!:()=>void;
  const late=new Promise<Response>(r=>{finishLate=()=>r(json(null))});
  const requests=vi.fn(async(_url:string,init?:RequestInit)=>{
   if(!_url.endsWith('/'+id+'.json')){ if(_url.includes('quiz-bank-222-'))return json({});if(_url.endsWith('/k1-01.json'))return json(data('k1-01'));throw new Error('unexpected fixture request') }
   if(++count===1){signal=init?.signal??undefined;return body?{ok:true,json:async()=>(await late).json()}:late}
   return json(id==='quiz-bank-222-a'?{}:good);
  });
  vi.stubGlobal('fetch',requests);
  const lib=await import('../src/data/load');vi.useFakeTimers();
  const load=()=>id==='index'?lib.loadIndex():lib.loadLesson('k1-01');
  const value=vi.fn();const fail=vi.fn();
  void load().then(value,fail);void load().then(value,fail);
  await vi.advanceTimersByTimeAsync(14999);
  expect(count).toBe(1);expect(signal?.aborted??false).toBe(false);
  expect(value).not.toHaveBeenCalled();expect(fail).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  await vi.advanceTimersByTimeAsync(999);expect(count).toBe(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(count).toBe(2);expect(signal?.aborted).toBe(true);
  expect(value).toHaveBeenCalledTimes(2);expect(value.mock.calls[0][0]).toMatchObject(id==="index"?{grades:good.grades}:{id:good.id,title:good.title});expect(value.mock.calls[1][0]).toEqual(value.mock.calls[0][0]);expect(fail).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
  finishLate();await vi.advanceTimersByTimeAsync(0);
  expect(value).toHaveBeenCalledTimes(2);
  expect(await load()).toEqual(value.mock.calls[0][0]);expect(count).toBe(2);
 });
}
