import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Home } from '../src/screens/Home';
import { emptyProgress } from '../src/progress/progress';

vi.mock('../src/art/Art', () => ({ Art: () => null, ArtStars: () => null }));
vi.mock('../src/components/CompanionStage', () => ({ CompanionStage: () => null }));
vi.mock('../src/components/ParentHoldGate', () => ({ ParentHoldGate: () => React.createElement('div', null, '請爸爸媽媽長按 2 秒') }));
vi.mock('../src/speech/voice-library', () => ({ hasVivianVoice: async () => true }));

vi.mock('../src/components/SupportPanel', () => ({ SupportPanel: () => null }));
vi.mock('../src/speech/say', () => ({ hasTaiwanVoice: () => true, say: vi.fn() }));

let dom: JSDOM | undefined;
let root: Root | undefined;
let sideways=false;
const changes = new Set<() => void>();
function rotate(v:boolean) { sideways=v; act(()=>changes.forEach(f=>f())); }
function overlay() { const d=document.createElement('dialog'); d.className='orientation-notice'; d.open=true; document.body.append(d);return d; }
const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));
async function open() {
  dom = new JSDOM('<div id="root"></div>', { url: 'https://example.test/', virtualConsole: new VirtualConsole(), pretendToBeVisual: true });
  for (const key of ['window','document','navigator','localStorage','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame']) {
    vi.stubGlobal(key,key==='window'?dom.window:(dom.window as any)[key]);
  }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  vi.useFakeTimers();
  sideways=false;changes.clear();
  dom.window.matchMedia=(query:string)=>({get matches(){return query.includes('landscape')&&sideways},addEventListener:(_e:string,f:()=>void)=>changes.add(f),removeEventListener:(_e:string,f:()=>void)=>changes.delete(f)}) as unknown as MediaQueryList;
  localStorage.setItem('chinesewords-voice-note-seen','1');
  const onOpenParent = vi.fn();
  root = createRoot(document.getElementById('root')!);
  await act(async()=>root!.render(React.createElement(Home,{
    index:{grades:[],versions:[]} as any,progress:emptyProgress(),onOpenParent,
    onOpenLesson:vi.fn(),onOpenLockedGrade:vi.fn(),onOpenSettings:vi.fn(),onOpenAbout:vi.fn(),onConfirmSupport:vi.fn(),
  })));
  return onOpenParent;
}
function pointer(type:string, button=0, isPrimary=true, pointerId=1) {
  const event=new dom!.window.MouseEvent(type,{bubbles:true,button,relatedTarget:null});
  Object.defineProperties(event,{isPrimary:{value:isPrimary},pointerId:{value:pointerId},pointerType:{value:'touch'}});
  act(()=>document.querySelector('[data-testid="btn-parent"]')!.dispatchEvent(event));
}
afterEach(async()=>{
  if(root)await act(async()=>root!.unmount());
  dom?.window.close();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  root=undefined;dom=undefined;
});

const holding=()=>document.querySelector('[data-testid="btn-parent"]')?.classList.contains('holding');
test('家長長按途中橫放再直放，不得由舊計時器開頁',async()=>{
 const enter=await open();pointer('pointerdown');tick(500);rotate(true);expect(holding()).toBe(false);rotate(false);tick(2000);expect(enter).not.toHaveBeenCalled();
 pointer('pointerdown');tick(1999);expect(enter).not.toHaveBeenCalled();tick(1);expect(enter).toHaveBeenCalledTimes(1);
});
test('橫放事件還沒送達，舊長按到期不能開頁',async()=>{
 const enter=await open();pointer('pointerdown');tick(1999);sideways=true;tick(1);expect(enter).not.toHaveBeenCalled();expect(holding()).toBe(false);
});
test('橫放時遲到按下不可建立長按',async()=>{
 const enter=await open();sideways=true;pointer('pointerdown');sideways=false;tick(2000);expect(enter).not.toHaveBeenCalled();
});
test('提示仍開著，遲到按下不可建立長按',async()=>{
 const enter=await open();const d=overlay();pointer('pointerdown');d.open=false;tick(2000);expect(enter).not.toHaveBeenCalled();
});
test('提示仍開著，舊長按到期不得開頁',async()=>{
 const enter=await open();pointer('pointerdown');tick(1999);const d=overlay();tick(1);expect(enter).not.toHaveBeenCalled();d.open=false;
});
test('正常直放媒體通知不打斷合法長按',async()=>{
 const enter=await open();pointer('pointerdown');tick(1000);rotate(false);tick(999);expect(enter).not.toHaveBeenCalled();tick(1);expect(enter).toHaveBeenCalledTimes(1);
});
