import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { About } from '../src/screens/About';
vi.mock('../src/art/Art',()=>({Art:()=>null}));
vi.mock('../src/speech/say',()=>({say:vi.fn()}));
let dom:JSDOM|undefined, root:Root|undefined;
let opened:ReturnType<typeof vi.fn>;
const tick=(ms:number)=>act(()=>vi.advanceTimersByTime(ms));
async function open(){
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 for(const k of ['window','document','navigator','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame'])vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('__BUILD_TIME__','test');
 opened=vi.fn();Object.defineProperty(dom.window,'open',{value:opened,configurable:true});vi.useFakeTimers();vi.stubGlobal('fetch',vi.fn(async()=>({ok:false})));
 root=createRoot(document.getElementById('root')!);
 await act(async()=>root!.render(React.createElement(About,{onBack:vi.fn()})));
}
function pointer(type:string,index=0,button=0,isPrimary=true,pointerId=1){
 const event=new dom!.window.MouseEvent(type,{bubbles:true,button,relatedTarget:null});
 Object.defineProperties(event,{isPrimary:{value:isPrimary},pointerId:{value:pointerId},pointerType:{value:'touch'}});
 act(()=>document.querySelectorAll('[data-testid="about-link"]')[index].dispatchEvent(event));
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.useRealTimers();vi.unstubAllGlobals();root=undefined;dom=undefined;});
test('關於頁次要或右鍵按住連結不應開外部頁面',async()=>{
 await open();pointer('pointerdown',0,2);tick(2200);expect(opened).not.toHaveBeenCalled();pointer('pointerup',0,2);
 pointer('pointerdown',1,0,false,2);tick(2200);expect(opened).not.toHaveBeenCalled();
});
test('關於頁 pointercancel 取消後不可打開外部頁面',async()=>{
 await open();pointer('pointerdown');tick(500);pointer('pointercancel');tick(2000);expect(opened).not.toHaveBeenCalled();
 expect(document.querySelector('.about-link-btn.holding')).toBeNull();
});
test('關於頁雙指重疊按住後離頁，舊定時器不可開外部頁面',async()=>{
 await open();pointer('pointerdown');tick(300);pointer('pointerdown',1,0,false,2);tick(200);await act(async()=>root!.unmount());root=undefined;tick(2000);expect(opened).not.toHaveBeenCalled();
});
test('關於頁 pagehide 中斷且回頁，不可把背景時間算作持續長按',async()=>{
 await open();pointer('pointerdown');tick(500);
 act(()=>window.dispatchEvent(new Event('pagehide')));tick(2000);act(()=>window.dispatchEvent(new Event('pageshow')));
 expect(opened).not.toHaveBeenCalled();expect(document.querySelector('.about-link-btn.holding')).toBeNull();
 pointer('pointerdown',1);tick(2000);expect(opened).toHaveBeenCalledTimes(1);
});
test('關於頁第二個手指不可蓋掉第一個定時器，原手指取消後不開外部頁面',async()=>{
 await open();pointer('pointerdown');tick(300);pointer('pointerdown',1,0,false,2);pointer('pointercancel',0);tick(2200);expect(opened).not.toHaveBeenCalled();
});
test('關於頁正常持續長按兩秒才開啟一次，短按不開',async()=>{
 await open();pointer('pointerdown');tick(300);pointer('pointerup');tick(2200);expect(opened).not.toHaveBeenCalled();
 pointer('pointerdown',1);tick(1999);expect(opened).not.toHaveBeenCalled();tick(1);expect(opened).toHaveBeenCalledTimes(1);tick(2500);expect(opened).toHaveBeenCalledTimes(1);
});
test('關於頁切到隱藏分頁時取消，回原頁不補開',async()=>{
 await open();pointer('pointerdown');tick(500);
 Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
 act(()=>document.dispatchEvent(new Event('visibilitychange')));tick(2000);
 Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});
 act(()=>document.dispatchEvent(new Event('visibilitychange')));
 expect(opened).not.toHaveBeenCalled();expect(document.querySelector('.about-link-btn.holding')).toBeNull();
});
test('關於頁視窗失焦時取消長按',async()=>{
 await open();pointer('pointerdown');tick(500);act(()=>window.dispatchEvent(new Event('blur')));tick(2000);expect(opened).not.toHaveBeenCalled();
});

test('關於頁 pagehide 後仍 visible，pageshow 前遲到按下不可開外部頁面',async()=>{
 await open();act(()=>window.dispatchEvent(new Event('pagehide')));
 pointer('pointerdown');expect(document.querySelector('.about-link-btn.holding')).toBeNull();tick(2200);expect(opened).not.toHaveBeenCalled();
 act(()=>window.dispatchEvent(new Event('pageshow')));pointer('pointerdown',1);tick(2000);expect(opened).toHaveBeenCalledTimes(1);
});
test('關於頁長按到期時已 hidden 但通知未送達，不得開外部頁面',async()=>{
 await open();pointer('pointerdown');tick(1999);
 Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
 tick(1);expect(opened).not.toHaveBeenCalled();expect(document.querySelector('.about-link-btn.holding')).toBeNull();
 Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});
 pointer('pointerdown',1);tick(2000);expect(opened).toHaveBeenCalledTimes(1);
});
test('關於頁 pageshow 後正常長按，visible 通知不打斷',async()=>{
 await open();act(()=>window.dispatchEvent(new Event('pagehide')));act(()=>window.dispatchEvent(new Event('pageshow')));
 pointer('pointerdown');tick(1000);act(()=>document.dispatchEvent(new Event('visibilitychange')));tick(999);expect(opened).not.toHaveBeenCalled();tick(1);expect(opened).toHaveBeenCalledTimes(1);
});
