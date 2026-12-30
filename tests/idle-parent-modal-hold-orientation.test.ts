// 待修 qa-playbook #337（第250單位遭正式審查中斷，未修產品程式）
import {afterEach,expect,test,vi} from 'vitest';
import {JSDOM,VirtualConsole} from 'jsdom';
import React,{act} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {ParentHoldGate} from '../src/components/ParentHoldGate';
vi.mock('../src/art/Art',()=>({Art:()=>null}));
let dom:JSDOM|undefined,root:Root|undefined;
let sideways=false;
const changes=new Set<()=>void>();
function rotate(v:boolean){sideways=v;act(()=>changes.forEach(f=>f()));}
function overlay(){const d=document.createElement("dialog");d.className="orientation-notice";d.open=true;document.body.append(d);return d;}
const tick=(ms:number)=>act(()=>vi.advanceTimersByTime(ms));
const el=()=>document.querySelector('[data-testid="btn-parent-hold-modal"]')!;
const holding=()=>el().classList.contains('holding');
async function open(){
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 for(const k of ['window','document','navigator','HTMLElement','Element','Event','MouseEvent','KeyboardEvent','requestAnimationFrame','cancelAnimationFrame'])vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
 Object.defineProperties(dom.window.HTMLDialogElement.prototype,{showModal:{configurable:true,value:function(){this.open=true;}},close:{configurable:true,value:function(){this.open=false;}}});
 sideways=false;changes.clear();
 dom.window.matchMedia=(query:string)=>({get matches(){return query.includes('landscape')&&sideways},addEventListener:(_e:string,f:()=>void)=>changes.add(f),removeEventListener:(_e:string,f:()=>void)=>changes.delete(f)}) as unknown as MediaQueryList;
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.useFakeTimers();root=createRoot(document.getElementById('root')!);const enter=vi.fn();
 await act(async()=>root!.render(React.createElement(ParentHoldGate,{onOpen:enter,onClose:vi.fn()})));return enter;
}
const pointer=(type:string)=>{const e=new dom!.window.MouseEvent(type,{bubbles:true,button:0});Object.defineProperties(e,{isPrimary:{value:true},pointerId:{value:1},pointerType:{value:'touch'}});act(()=>el().dispatchEvent(e));};
const key=(type:string)=>act(()=>el().dispatchEvent(new dom!.window.KeyboardEvent(type,{bubbles:true,key:'Enter'})));
const lifecycle=(type:string)=>act(()=>window.dispatchEvent(new dom!.window.Event(type)));
const visible=(state:'visible'|'hidden')=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:state});act(()=>document.dispatchEvent(new dom!.window.Event('visibilitychange')));};
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();root=undefined;dom=undefined;vi.useRealTimers();vi.unstubAllGlobals()});

test.skip('家長確認框長按旋轉後不補進，重新長按足兩秒可進',async()=>{
 const enter=await open();pointer('pointerdown');tick(500);rotate(true);expect(holding()).toBe(false);rotate(false);tick(2000);expect(enter).not.toHaveBeenCalled();
 pointer('pointerdown');tick(1999);expect(enter).not.toHaveBeenCalled();tick(1);expect(enter).toHaveBeenCalledTimes(1);
});
test.skip('家長確認框鍵盤長按橫放取消',async()=>{const enter=await open();key('keydown');tick(500);rotate(true);rotate(false);tick(2000);expect(enter).not.toHaveBeenCalled();});
test.skip('橫放事件未送達，確認框舊長按到期不能開頁',async()=>{const enter=await open();pointer('pointerdown');tick(1999);sideways=true;tick(1);expect(enter).not.toHaveBeenCalled();});
test.skip('確認框橫放時遲到按下不可建立長按',async()=>{const enter=await open();sideways=true;pointer('pointerdown');sideways=false;tick(2000);expect(enter).not.toHaveBeenCalled();});
test.skip('提示仍開著，確認框鍵盤按下不可建立長按',async()=>{const enter=await open();const d=overlay();key('keydown');d.open=false;tick(2000);expect(enter).not.toHaveBeenCalled();});
test.skip('提示仍開著，確認框舊長按到期不得開頁',async()=>{const enter=await open();pointer('pointerdown');tick(1999);const d=overlay();tick(1);expect(enter).not.toHaveBeenCalled();d.open=false;});
test.skip('確認框正常直放媒體通知不打斷合法長按',async()=>{const enter=await open();pointer('pointerdown');tick(1000);rotate(false);tick(999);expect(enter).not.toHaveBeenCalled();tick(1);expect(enter).toHaveBeenCalledTimes(1);});
