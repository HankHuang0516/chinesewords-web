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

// Official shared builds do not warm the home page. Exercise two lesson scopes,
// including the lazy hash-map shards rather than the legacy recording URLs.
for(const stall of ['headers','body'] as const)test(`共用正式模式 ${stall} 四筆卡住，切課後釋放槽並跳過舊課未開始的預載`,async()=>{
 vi.resetModules();vi.stubEnv('BASE_URL',base);vi.stubEnv('VITE_CW_SHARED_MEDIA','production');
 vi.stubGlobal('location',{hostname:'localhost',origin:'http://localhost',pathname:base,hash:'#/lesson/k1-01'});
 const old=Array.from({length:6},(_,i)=>`k1-01/old-${i}.mp3`);
 const next=Array.from({length:5},(_,i)=>`k1-02/new-${i}.mp3`);
 const media='/AiHankApps/chinesewords/media/';
 const paths=Object.fromEntries([...old,...next].map((file,i)=>[`voice/${file}`,media+(i+1).toString(16).padStart(64,'0')+'.mp3']));
 const reverse=new Map(Object.entries(paths).map(([file,url])=>[url,file.slice(6)]));
 const calls:string[]=[],signals:AbortSignal[]=[]; const release:(()=>void)[]=[];
 let block=true;
 vi.stubGlobal('fetch',vi.fn(async(url:string,opts?:RequestInit)=>{
  if(url===base+'media-map.json')return json({version:2,entries:{'art/ui/example.webp':media+'a'.repeat(64)+'.webp'},shards:['k1-01','k1-02']});
  for(const [scope,list] of [['k1-01',old],['k1-02',next]] as const){
   if(url===base+`voice/${scope}/index.json`)return json({version:'fixture',files:{},warm:list});
   if(url===base+`media-map/${scope}.json`)return json({version:1,entries:Object.fromEntries(list.map(f=>[`voice/${f}`,paths[`voice/${f}`]]))});
  }
  const file=reverse.get(url);
  if(!file)throw new Error('Unexpected URL');
  calls.push(file);
  if(block&&old.slice(0,4).includes(file)){
   if(opts?.signal)signals.push(opts.signal);
   if(stall==='headers')return new Promise<Response>(r=>release.push(()=>r(new Response('late'))));
   return {ok:true,arrayBuffer:()=>new Promise<ArrayBuffer>(r=>release.push(()=>r(new ArrayBuffer(1))))};
  }
  return new Response('valid');
 }));
 await (await import('../src/media/shared-media')).loadSharedMedia();
 const lib=await import('../src/speech/voice-library');
 vi.spyOn(console,'error').mockImplementation(()=>{});
 vi.useFakeTimers();
 lib.preloadVoice(null);await vi.advanceTimersByTimeAsync(0);expect(calls).toEqual([]);
 lib.preloadVoice('k1-01');await vi.advanceTimersByTimeAsync(0);expect(calls).toEqual(old.slice(0,4));
 lib.preloadVoice('k1-02');await vi.advanceTimersByTimeAsync(14999);expect(calls).toEqual(old.slice(0,4));
 await vi.advanceTimersByTimeAsync(1);
 expect(calls).toEqual([...old.slice(0,4),...next]);expect(signals).toHaveLength(4);expect(signals.every(s=>s.aborted)).toBe(true);
 block=false;release.forEach(fn=>fn());await vi.advanceTimersByTimeAsync(0);
 lib.preloadVoice('k1-02');await vi.advanceTimersByTimeAsync(0);expect(calls).toEqual([...old.slice(0,4),...next]);
 lib.preloadVoice('k1-01');await vi.advanceTimersByTimeAsync(0);expect(calls).toEqual([...old.slice(0,4),...next,...old]);
 expect(vi.getTimerCount()).toBe(0);
});
