import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
const good=readFileSync('public/voice/companions/yuanyuan/greeting-first.mp3.b64','utf8').trim();
const base='/AiHankApps/bpmf/b/test-build/';
const path='voice/companions/yuanyuan/greeting-first.mp3.b64';
const hash='/AiHankApps/bpmf/media/'+'a'.repeat(64)+'.mp3.b64';
const line={category:'greeting' as const,index:0,text:'你好，我是圓圓！',file:'greeting-first.mp3.b64'};
async function setup(shared:boolean, bodyStalls:boolean){
 vi.resetModules();
 vi.stubEnv('BASE_URL',base);vi.stubEnv('VITE_CW_SHARED_MEDIA',shared?'1':'0');
 vi.stubGlobal('location',{hostname:'localhost',origin:'http://localhost'});
 vi.stubGlobal('window',{speechSynthesis:{getVoices:()=>[],speak:vi.fn(),cancel:vi.fn()}});
 vi.spyOn(console,'error').mockImplementation(()=>{});
 const url=shared?hash:base+path+'?v=107';
 let calls=0, firstSignal:AbortSignal|undefined, finishLate!:()=>void;
 const late=new Promise<Response>(resolve=>{finishLate=()=>resolve(new Response(good))});
 const requests=vi.fn(async(u:string,init?:RequestInit)=>{
  if(u===url){
   if(++calls>1)return new Response(good);
   firstSignal=init?.signal??undefined;
   if(bodyStalls)return {ok:true,text:async()=>(await late).text()} as Response;
   return late;
  }
  return new Response(JSON.stringify({version:'fixture',files:{}}));
 });
 if(shared)requests.mockResolvedValueOnce(new Response(JSON.stringify({version:1,entries:{[path]:hash}})));
 vi.stubGlobal('fetch',requests);
 if(shared)await (await import('../src/media/shared-media')).loadSharedMedia();
 const played=vi.fn<(url:string)=>Promise<void>>().mockResolvedValue(undefined);
 let audio!:AudioStub;
 class AudioStub{src='';currentTime=0;onended:(()=>void)|null=null;onerror:(()=>void)|null=null;constructor(){audio=this}play(){return played(this.src)}pause(){}}
 vi.stubGlobal('Audio',AudioStub);
 const made=vi.spyOn(URL,'createObjectURL');
 const {sayCompanionLine}=await import('../src/speech/say');
 vi.useFakeTimers();
 const tap=async()=>{sayCompanionLine(line);await vi.advanceTimersByTimeAsync(0)};
 return {tap,calls:()=>calls,signal:()=>firstSignal,finishLate,played,made,player:()=>audio};
}
afterEach(()=>{vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();vi.unstubAllEnvs();vi.resetModules()});
for(const shared of [false,true])for(const bodyStalls of [false,true]){
 test(`錄音 ${shared?'shared':'legacy'} ${bodyStalls?'回應本文':'HTTP回應'}卡住逾時後，下次點聽重抓，舊回應不干擾`,async()=>{
  const c=await setup(shared,bodyStalls);await c.tap();
  expect(c.calls()).toBe(1);expect(c.played).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(14999);
  expect(c.played).not.toHaveBeenCalled();expect(c.calls()).toBe(1);
  expect(c.signal()?.aborted??false).toBe(false);
  await vi.advanceTimersByTimeAsync(1);
  await c.tap();
  expect(c.calls()).toBe(2);
  expect(c.signal()?.aborted).toBe(true);
  expect(c.played).toHaveBeenCalledTimes(1);
  expect(vi.getTimerCount()).toBe(0);
  const successful=c.player().src;
  c.finishLate();await vi.advanceTimersByTimeAsync(0);
  expect(c.played).toHaveBeenCalledTimes(1);expect(c.made).toHaveBeenCalledTimes(1);
  c.player().onended?.();await c.tap();
  expect(c.calls()).toBe(2);expect(c.player().src).toBe(successful);
 });
}
