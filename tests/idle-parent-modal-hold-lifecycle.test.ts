import {afterEach,expect,test,vi} from 'vitest';
import {JSDOM,VirtualConsole} from 'jsdom';
import React,{act} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {ParentHoldGate} from '../src/components/ParentHoldGate';
vi.mock('../src/art/Art',()=>({Art:()=>null}));
let dom:JSDOM|undefined,root:Root|undefined;
const tick=(ms:number)=>act(()=>vi.advanceTimersByTime(ms));
const el=()=>document.querySelector('[data-testid="btn-parent-hold-modal"]')!;
const holding=()=>el().classList.contains('holding');
async function open(){
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 for(const k of ['window','document','navigator','HTMLElement','Element','Event','MouseEvent','KeyboardEvent','requestAnimationFrame','cancelAnimationFrame'])vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
 Object.defineProperties(dom.window.HTMLDialogElement.prototype,{showModal:{configurable:true,value:function(){this.open=true;}},close:{configurable:true,value:function(){this.open=false;}}});
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.useFakeTimers();root=createRoot(document.getElementById('root')!);const enter=vi.fn();
 await act(async()=>root!.render(React.createElement(ParentHoldGate,{onOpen:enter,onClose:vi.fn()})));return enter;
}
const pointer=(type:string)=>{const e=new dom!.window.MouseEvent(type,{bubbles:true,button:0});Object.defineProperties(e,{isPrimary:{value:true},pointerId:{value:1},pointerType:{value:'touch'}});act(()=>el().dispatchEvent(e));};
const key=(type:string)=>act(()=>el().dispatchEvent(new dom!.window.KeyboardEvent(type,{bubbles:true,key:'Enter'})));
const lifecycle=(type:string)=>act(()=>window.dispatchEvent(new dom!.window.Event(type)));
const visible=(state:'visible'|'hidden')=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:state});act(()=>document.dispatchEvent(new dom!.window.Event('visibilitychange')));};
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();root=undefined;dom=undefined;vi.useRealTimers();vi.unstubAllGlobals()});
test('家長長按對話框 pagehide 後不補進，重新按足兩秒可進',async()=>{const enter=await open();pointer('pointerdown');tick(300);lifecycle('pagehide');tick(2200);lifecycle('pageshow');expect(enter).not.toHaveBeenCalled();expect(holding()).toBe(false);pointer('pointerdown');tick(1999);expect(enter).not.toHaveBeenCalled();tick(1);expect(enter).toHaveBeenCalledTimes(1);});
test('家長長按對話框切到背景取消鍵盤長按',async()=>{const enter=await open();key('keydown');tick(300);visible('hidden');tick(2200);visible('visible');expect(enter).not.toHaveBeenCalled();expect(holding()).toBe(false);key('keydown');tick(2000);expect(enter).toHaveBeenCalledTimes(1);});
test('家長長按對話框視窗失焦取消，不補進',async()=>{const enter=await open();pointer('pointerdown');tick(300);lifecycle('blur');tick(2200);expect(enter).not.toHaveBeenCalled();expect(holding()).toBe(false);});
test('家長長按對話框遺失指標捕獲取消',async()=>{const enter=await open();pointer('pointerdown');tick(300);pointer('lostpointercapture');tick(2200);expect(enter).not.toHaveBeenCalled();expect(holding()).toBe(false);});
test('家長長按對話框背景時不開始指標或鍵盤長按',async()=>{const enter=await open();visible('hidden');pointer('pointerdown');tick(2200);expect(enter).not.toHaveBeenCalled();key('keydown');tick(2200);expect(enter).not.toHaveBeenCalled();expect(holding()).toBe(false);});

test('家長對話框 pagehide 後仍 visible，pageshow 前不可啟動長按',async()=>{
 const enter=await open();lifecycle('pagehide');pointer('pointerdown');expect(holding()).toBe(false);tick(2200);expect(enter).not.toHaveBeenCalled();
 key('keydown');expect(holding()).toBe(false);tick(2200);expect(enter).not.toHaveBeenCalled();
 lifecycle('pageshow');pointer('pointerdown');tick(2000);expect(enter).toHaveBeenCalledTimes(1);
});
test('家長對話框長按到期已 hidden 但尚無通知，不得開啟',async()=>{
 const enter=await open();key('keydown');tick(1999);Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
 tick(1);expect(enter).not.toHaveBeenCalled();expect(holding()).toBe(false);
 Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});
 key('keydown');tick(2000);expect(enter).toHaveBeenCalledTimes(1);
});
test('家長對話框 pageshow 後鍵盤正常長按兩秒，visible 通知不打斷',async()=>{
 const enter=await open();lifecycle('pagehide');lifecycle('pageshow');key('keydown');tick(1000);visible('visible');tick(999);expect(enter).not.toHaveBeenCalled();tick(1);expect(enter).toHaveBeenCalledTimes(1);
});
