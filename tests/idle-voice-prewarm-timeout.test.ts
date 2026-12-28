import {afterEach, expect, test, vi} from 'vitest';
const base='/AiHankApps/chinesewords/b/test-build/';
const files=Array.from({length:6},(_,i)=>`common/warm-${i}.mp3`);
const lessonFiles=Array.from({length:5},(_,i)=>`common/lesson-${i}.mp3`);
const json=(data:unknown)=>new Response(JSON.stringify(data));
async function setup(stall:'headers'|'body',holdLesson=false){
 vi.resetModules();vi.stubEnv('BASE_URL',base);vi.stubEnv('VITE_CW_SHARED_MEDIA','0');
 vi.stubGlobal('location',{hostname:'localhost',origin:'http://localhost',pathname:base,hash:'#/lesson/k1-01'});
 let stalled=true;const signals:AbortSignal[]=[];const release:(()=>void)[]=[];const calls:string[]=[]; const lessonRelease:(()=>void)[]=[];
 const fetch=vi.fn(async(url:string,opts?:RequestInit)=>{
  if(url.includes('/index.json'))return json({version:'fixture',files:{},warm:url.includes('/common/')?files:lessonFiles});
  const file=url.split('/voice/')[1].split('?')[0];calls.push(file);
  if(stalled&&files.slice(0,4).includes(file)){
   if(opts?.signal)signals.push(opts.signal);
   if(stall==='headers')return new Promise<Response>(resolve=>release.push(()=>resolve(new Response('late'))));
   return {ok:true,arrayBuffer:()=>new Promise<ArrayBuffer>(resolve=>release.push(()=>resolve(new ArrayBuffer(1))))};
  }
  if(holdLesson&&lessonFiles.includes(file))return new Promise<Response>(r=>lessonRelease.push(()=>r(new Response('valid'))));
  return new Response('valid');
 });
 vi.stubGlobal('fetch',fetch);
 const lib=await import('../src/speech/voice-library');vi.useFakeTimers();
 return {lib,calls,signals,release:()=>{stalled=false;release.forEach(fn=>fn());},releaseLesson:()=>lessonRelease.shift()?.()};
}
afterEach(()=>{vi.useRealTimers();vi.unstubAllGlobals();vi.unstubAllEnvs();vi.restoreAllMocks();vi.resetModules()});
for(const stall of ['headers','body'] as const)test(`錄音預載四個 ${stall} 卡住後釋放工作槽，下一課仍能預載`,async()=>{
 const c=await setup(stall);
 c.lib.preloadVoice(null);await vi.advanceTimersByTimeAsync(0);
 expect(c.calls).toEqual(files.slice(0,4));
 c.lib.preloadVoice('k1-01');await vi.advanceTimersByTimeAsync(14999);
 expect(c.calls).toEqual(files.slice(0,4));
 await vi.advanceTimersByTimeAsync(1);
 expect(c.calls).toEqual([...files,...lessonFiles]);
 expect(c.signals).toHaveLength(4);expect(c.signals.every(s=>s.aborted)).toBe(true);
 c.release();await vi.advanceTimersByTimeAsync(0);
 c.lib.preloadVoice('k1-01');await vi.advanceTimersByTimeAsync(0);
 expect(c.calls).toEqual([...files,...lessonFiles]);
 c.lib.preloadVoice(null);await vi.advanceTimersByTimeAsync(0);
 expect(c.calls).toEqual([...files,...lessonFiles,...files.slice(0,4)]);
 expect(vi.getTimerCount()).toBe(0);
});

test('逾時後舊回應晚到不重複釋放4個工作槽，新課最多同時4個',async()=>{
 const c=await setup('headers',true);
 c.lib.preloadVoice(null);await vi.advanceTimersByTimeAsync(0);
 c.lib.preloadVoice('k1-01');await vi.advanceTimersByTimeAsync(15000);
 expect(c.calls).toEqual([...files,...lessonFiles.slice(0,4)]);
 c.release();await vi.advanceTimersByTimeAsync(0);
 expect(c.calls).toEqual([...files,...lessonFiles.slice(0,4)]);
 c.releaseLesson();await vi.advanceTimersByTimeAsync(0);
 expect(c.calls).toEqual([...files,...lessonFiles]);
 for(let i=0;i<4;i++)c.releaseLesson();
 await vi.advanceTimersByTimeAsync(0);expect(vi.getTimerCount()).toBe(0);
});
