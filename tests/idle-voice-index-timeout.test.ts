import { afterEach, expect, test, vi } from 'vitest';
type Mode='legacy'|'canary'|'production';
const base='/AiHankApps/chinesewords/b/test-build/';
const hash='/AiHankApps/chinesewords/media/'+'a'.repeat(64)+'.mp3';
const json=(data:unknown)=>new Response(JSON.stringify(data));
const index={version:'fixture',files:{爸爸:'common/sample.mp3'},warm:['common/sample.mp3']};
const other={version:'other',files:{其他:'common/sample.mp3'},warm:['common/sample.mp3']};
async function setup(mode:Mode,target:'common'|'k1-01',body:boolean){
 vi.resetModules();vi.stubEnv('BASE_URL',base);vi.stubEnv('VITE_CW_SHARED_MEDIA',mode==='production'?'production':mode==='canary'?'1':'0');
 vi.stubGlobal('location',{hostname:'localhost',origin:'http://localhost',pathname:base,hash:'#/'});
 const requests=vi.fn();vi.stubGlobal('fetch',requests);
 if(mode!=='legacy'){
  requests.mockResolvedValueOnce(json(mode==='production'?{version:2,entries:{'art/ui/example.webp':hash.replace('.mp3','.webp')},shards:['common']}:{version:1,entries:{'voice/common/sample.mp3':hash}}));
  await (await import('../src/media/shared-media')).loadSharedMedia();requests.mockClear();
 }
 let firstSignal:AbortSignal|undefined, finishLate!:()=>void;
 const late=new Promise<Response>(r=>{finishLate=()=>r(json({version:'old',files:{爸爸:'common/stale.mp3'},warm:['common/stale.mp3']}))});
 let targetCount=0,commonCount=0;
 requests.mockImplementation(async(url:string,init?:RequestInit)=>{
  if(url===base+'voice/'+target+'/index.json'){
   if(++targetCount===1){
    firstSignal=init?.signal??undefined;
    if(mode!=='legacy')expect(init?.redirect).toBe('error');
    return body?{ok:true,json:async()=>(await late).json()}:late;
   }
   return json(index);
  }
  if(url===base+'voice/common/index.json'){commonCount++;return json(other)}
  if(mode==='production'&&url===base+'media-map/common.json')return json({version:1,entries:{'voice/common/sample.mp3':hash}});
  throw new Error('unexpected request '+url);
 });
 const lib=await import('../src/speech/voice-library');
 return {...lib,targetCount:()=>targetCount,commonCount:()=>commonCount,firstSignal:()=>firstSignal,finishLate};
}
afterEach(()=>{vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();vi.unstubAllEnvs();vi.resetModules()});
for(const mode of ['legacy','canary','production'] as const)for(const target of ['common','k1-01'] as const)for(const body of [true,false]){
 test(`語音索引 ${mode}/${target} ${body?'JSON本文':'HTTP'} 逾時可恢復，舊資料不覆蓋新索引`,async()=>{
  const c=await setup(mode,target,body);vi.useFakeTimers();
  const settle=vi.fn();
  void c.findRecording('爸爸',target).then(v=>settle('ok',v),()=>settle('error'));
  await vi.advanceTimersByTimeAsync(14999);
  expect(c.targetCount()).toBe(1);expect(settle).not.toHaveBeenCalled();expect(c.firstSignal()?.aborted??false).toBe(false);
  await vi.advanceTimersByTimeAsync(1);
  const retry=vi.fn();void c.findRecording('爸爸',target).then(v=>retry(v),e=>retry(e));
  await vi.advanceTimersByTimeAsync(0);
  expect(c.targetCount()).toBe(2);expect(c.firstSignal()?.aborted).toBe(true);
  expect(settle.mock.calls).toEqual(mode==='legacy'?[['ok',null]]:[['error']]);
  const result={url:mode==='legacy'?base+'voice/common/sample.mp3?v=fixture':hash,key:'common/sample.mp3'};
  expect(retry.mock.calls).toEqual([[result]]);expect(vi.getTimerCount()).toBe(0);
  c.finishLate();await vi.advanceTimersByTimeAsync(0);
  expect(settle).toHaveBeenCalledTimes(1);expect(retry).toHaveBeenCalledTimes(1);
  expect(await c.findRecording('爸爸',target)).toEqual(result);expect(c.targetCount()).toBe(2);
  expect(c.commonCount()).toBe(target==='common'?0:1);
 });
}
