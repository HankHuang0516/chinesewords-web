import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
const data=(id:string)=>JSON.parse(readFileSync('public/content/'+id+'.json','utf8'));
const json=(v:unknown)=>new Response(JSON.stringify(v));
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();vi.resetModules()});
for(const id of ['index','bpmf-01'])for(const body of [false,true]){
 test(`教材 ${id} ${body?'JSON本文':'HTTP'}停住逾時自動重抓，重進不留壞快取`,async()=>{
  vi.resetModules();
  const good=data(id);let signal:AbortSignal|undefined,finishLate!:()=>void;
  const late=new Promise<Response>(r=>{finishLate=()=>r(json(null))});
  const requests=vi.fn(async(_url:string,init?:RequestInit)=>{
   if(requests.mock.calls.length===1){signal=init?.signal??undefined;return body?{ok:true,json:async()=>(await late).json()}:late}
   return json(good);
  });
  vi.stubGlobal('fetch',requests);
  const lib=await import('../src/data/load');vi.useFakeTimers();
  const load=()=>id==='index'?lib.loadIndex():lib.loadLesson(id);
  const value=vi.fn();const fail=vi.fn();
  void load().then(value,fail);void load().then(value,fail);
  await vi.advanceTimersByTimeAsync(14999);
  expect(requests).toHaveBeenCalledTimes(1);expect(signal?.aborted??false).toBe(false);
  expect(value).not.toHaveBeenCalled();expect(fail).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  await vi.advanceTimersByTimeAsync(999);expect(requests).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(requests).toHaveBeenCalledTimes(2);expect(signal?.aborted).toBe(true);
  expect(value.mock.calls).toEqual([[good],[good]]);expect(fail).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
  finishLate();await vi.advanceTimersByTimeAsync(0);
  expect(value).toHaveBeenCalledTimes(2);
  expect(await load()).toEqual(good);expect(requests).toHaveBeenCalledTimes(2);
 });
}
