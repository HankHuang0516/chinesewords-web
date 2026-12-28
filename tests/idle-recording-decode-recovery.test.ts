import { afterEach, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
const good=readFileSync('public/voice/companions/xiaocheng/01.mp3.b64','utf8').trim();
const bad=btoa('temporary invalid mp3 bytes');
const wait=()=>new Promise<void>(r=>setTimeout(r,10));
const base='/AiHankApps/chinesewords/b/test-build/';
const path='voice/companions/xiaocheng/01.mp3.b64';
const hash='/AiHankApps/chinesewords/media/'+'a'.repeat(64)+'.mp3.b64';

let cleanup:(()=>void)|undefined;
async function setup(shared:boolean){
 vi.resetModules();vi.stubEnv('BASE_URL',base);vi.stubEnv('VITE_CW_SHARED_MEDIA',shared?'1':'0');
 vi.stubGlobal('location',{hostname:'localhost',origin:'http://localhost'});
 vi.stubGlobal('window',{innerWidth:390,innerHeight:844,speechSynthesis:{getVoices:()=>[],speak:vi.fn(),cancel:vi.fn()}});
 vi.spyOn(console,'error').mockImplementation(()=>{});
 const url=shared?hash:base+path+'?v=118';
 let calls=0;
 const requests=vi.fn(async(u:string)=>{
  if(u===url)return new Response(++calls===1?bad:good);
  return new Response(JSON.stringify({version:'fixture',files:{}}));
 });
 if(shared){requests.mockResolvedValueOnce(new Response(JSON.stringify({version:1,entries:{[path]:hash}})));}
 vi.stubGlobal('fetch',requests);
 if(shared)await (await import('../src/media/shared-media')).loadSharedMedia();
 const attempts=vi.fn<(url:string)=>Promise<void>>().mockResolvedValue(undefined);
 let audio!:AudioStub;
 class AudioStub{src='';currentTime=0;onended:(()=>void)|null=null;onerror:(()=>void)|null=null;error:{code:number}|null=null;constructor(){audio=this}play(){return attempts(this.src)}pause(){}}
 vi.stubGlobal('Audio',AudioStub);
 const revoke=vi.spyOn(URL,'revokeObjectURL');
 const {sayCompanion,stopSaying}=await import('../src/speech/say');
 cleanup=stopSaying;
 const tap=async()=>{sayCompanion('xiaocheng',0);await wait();};
 return {tap,stopSaying,calls:()=>calls,attempts,player:()=>audio,revoke};
}
afterEach(()=>{cleanup?.();cleanup=undefined;vi.restoreAllMocks();vi.unstubAllGlobals();vi.unstubAllEnvs();vi.resetModules()});
for(const shared of [false,true]){
 for (const code of [3,4]) test(`b64 ${shared?'shared':'legacy'} 解碼事件 ${code}失敗只在下次點聽重抓，成功 blob 快取保留`,async()=>{
  const c=await setup(shared);await c.tap();const first=c.player().src;
  c.player().error={code};c.player().onerror?.();await wait();
  expect(c.calls()).toBe(1);
  await c.tap();const second=c.player().src;expect(c.calls()).toBe(2);expect(second).not.toBe(first);expect(c.revoke).toHaveBeenCalledWith(first);
  c.player().onended?.();await c.tap();expect(c.calls()).toBe(2);expect(c.player().src).toBe(second);
 });
 test(`b64 ${shared?'shared':'legacy'} NotSupportedError 失敗下次點聽重抓`,async()=>{
  const c=await setup(shared);c.attempts.mockRejectedValueOnce(new DOMException('invalid mp3','NotSupportedError'));
  await c.tap();const first=c.player().src;
  await c.tap();expect(c.calls()).toBe(2);expect(c.player().src).not.toBe(first);expect(c.revoke).toHaveBeenCalledWith(first);
 });
}
test('手勢 NotAllowedError 不清除快取或誤撤銷 blob',async()=>{
 const c=await setup(true);c.attempts.mockRejectedValueOnce(new DOMException('gesture','NotAllowedError'));
 await c.tap();const first=c.player().src;await c.tap();expect(c.calls()).toBe(1);expect(c.player().src).toBe(first);expect(c.revoke).not.toHaveBeenCalled();
});
test('已取消的舊 NotSupportedError 不清除後續有效播放',async()=>{
 const c=await setup(true);let reject!: (e:unknown)=>void;c.attempts.mockImplementationOnce(()=>new Promise((_,r)=>{reject=r}));
 await c.tap();const first=c.player().src;await c.tap();reject(new DOMException('old','NotSupportedError'));await wait();
 expect(c.revoke).not.toHaveBeenCalled();await c.tap();expect(c.calls()).toBe(1);expect(c.player().src).toBe(first);
});

test('媒體中止事件不是解碼失敗，不清除已下載 blob',async()=>{
 const c=await setup(true);await c.tap();const first=c.player().src;
 c.player().error={code:1};c.player().onerror?.();await c.tap();
 expect(c.calls()).toBe(1);expect(c.player().src).toBe(first);expect(c.revoke).not.toHaveBeenCalled();
});
