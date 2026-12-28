import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';

let dom: JSDOM | undefined;
type Failure = 'network' | 'http' | 'text' | 'decode-html' | 'decode-truncated' | 'headers-stall' | 'body-stall';
const target = 'confetti-01';
async function setup(failure?: Failure){
 vi.resetModules();
 dom=new JSDOM('<body></body>',{url:'https://example.test/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
 const win=dom.window;
 vi.stubGlobal('window',win);vi.stubGlobal('document',win.document);
 Object.defineProperty(win,'matchMedia',{value:()=>({matches:false})});
 const draw=vi.fn();
 vi.spyOn(win.HTMLCanvasElement.prototype,'getContext').mockReturnValue({
  setTransform:vi.fn(),clearRect:vi.fn(),save:vi.fn(),restore:vi.fn(),translate:vi.fn(),rotate:vi.fn(),drawImage:draw
 } as unknown as CanvasRenderingContext2D);
 class TestImage {
  private value='';
  onerror: (()=>void)|null=null;
  get src(){return this.value}
  set src(value:string){
   this.value=value;
   if(value.endsWith('<html>temporary</html>')||value.endsWith('UklGRgAAAAA='))queueMicrotask(()=>this.onerror?.());
  }
  get complete(){return this.src!==''}
  get naturalWidth(){return this.complete&&!this.src.endsWith('<html>temporary</html>')&&!this.src.endsWith('UklGRgAAAAA=')?100:0}
  get naturalHeight(){return this.naturalWidth}
 }
 vi.stubGlobal('Image',TestImage);
 vi.spyOn(Math,'random').mockReturnValue(0.01);
 let time=0;let frame:FrameRequestCallback|undefined;let id=0;
 vi.spyOn(performance,'now').mockImplementation(()=>time);
 vi.stubGlobal('requestAnimationFrame',(callback:FrameRequestCallback)=>{frame=callback;return ++id});
 let fail=Boolean(failure);
 let release: (()=>void)|undefined; let signal: AbortSignal|undefined;
 type SpriteResponse={ok:boolean;text:()=>Promise<string>;status?:number};
 const requests=vi.fn(async(url:string,opts?:RequestInit)=>{
  const key=url.match(/fx-ai\/([^/]+)\.webp\.b64/)![1];
  if(key===target&&fail){fail=false; signal=opts?.signal??undefined;
   if(failure==='headers-stall')return new Promise<SpriteResponse>(r=>{release=()=>r({ok:true,text:async()=>'<html>temporary</html>'});});
   if(failure==='body-stall')return {ok:true,text:()=>new Promise<string>(r=>{release=()=>r('<html>temporary</html>');})};
   if(failure==='network')throw Error('temporary offline');
   if(failure==='http')return {ok:false,status:503,text:async()=>''};
   if(failure==='decode-html')return {ok:true,text:async()=>'<html>temporary</html>'};
   if(failure==='decode-truncated')return {ok:true,text:async()=>'UklGRgAAAAA='};
   return {ok:true,text:async():Promise<string>=>{throw Error('temporary body failure')}};
  }
  return {ok:true,text:async()=>key};
 });
 vi.stubGlobal('fetch',requests);
 const {celebrate}=await import('../src/fx/celebrate');
 const count=()=>requests.mock.calls.filter(([u])=>u.includes(`/${target}.webp.b64`)).length;
 const drawn=()=>draw.mock.calls.filter(([img])=>img.src===`data:image/webp;base64,${target}`).length;
 const settle=async()=>{for(let i=0;i<8;i++)await Promise.resolve();};
 const tick=async(ms:number)=>{time+=ms;const cb=frame;frame=undefined;cb?.(time);await settle();};
 async function begin(){celebrate('correct');await settle();await tick(20);}
 async function finish(){for(let i=0;i<80&&frame;i++)await tick(20);expect(document.querySelector('.fx-celebrate')).toBeNull();}
 return {begin,finish,count,drawn,tick,requests,signal:()=>signal,release:()=>release?.(),settle};
}
afterEach(()=>{dom?.window.close();vi.restoreAllMocks();vi.useRealTimers();vi.unstubAllGlobals();dom=undefined});
for(const failure of ['network','http','text','decode-html','decode-truncated'] as const){
 test(`答對彩紙 ${failure} 暫時失敗，不逐幀重抓，下次答對恢復圖片`,async()=>{
  const c=await setup(failure);await c.begin();expect(c.count()).toBe(1);expect(c.drawn()).toBe(0);
  await c.finish();expect(c.count()).toBe(1);expect(c.drawn()).toBe(0);
  await c.begin();expect(c.count()).toBe(2);expect(c.drawn()).toBeGreaterThan(0);
  await c.finish();const drawn=c.drawn();await c.begin();expect(c.count()).toBe(2);expect(c.drawn()).toBeGreaterThan(drawn);
 });
}
test('正常連續答對沿用成功彩紙，不重抓其他素材',async()=>{
 const c=await setup();await c.begin();expect(c.count()).toBe(1);expect(c.drawn()).toBeGreaterThan(0);
 const requestCount=c.requests.mock.calls.length;
 await c.finish();await c.begin();expect(c.count()).toBe(1);expect(c.requests.mock.calls.length).toBe(requestCount);
});

for(const failure of ['headers-stall','body-stall'] as const){
 test(`答對彩紙 ${failure} 卡住15秒後，下次答對恢復，晚到不影響成功快取`,async()=>{
  vi.useFakeTimers();
  const c=await setup(failure);
  await c.begin();await c.finish();expect(c.count()).toBe(1);expect(c.drawn()).toBe(0);
  await vi.advanceTimersByTimeAsync(14_999);
  expect(c.signal()?.aborted??false).toBe(false);
  await c.begin();await c.finish();expect(c.count()).toBe(1);
  await vi.advanceTimersByTimeAsync(1);
  await c.begin();expect(c.count()).toBe(2);expect(c.signal()?.aborted).toBe(true);expect(c.drawn()).toBeGreaterThan(0);
  c.release();await c.settle();
  await c.finish();const drawn=c.drawn();await c.begin();expect(c.count()).toBe(2);expect(c.drawn()).toBeGreaterThan(drawn);
  await c.finish();expect(vi.getTimerCount()).toBe(0);
 });
}
