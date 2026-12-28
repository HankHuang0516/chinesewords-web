import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { emptyProgress } from '../src/progress/progress';
const voice=vi.hoisted(()=>({taiwan:false,recorded:vi.fn<()=>Promise<boolean>>()}));
vi.mock('../src/art/Art',()=>({Art:()=>null,ArtStars:()=>null}));
vi.mock('../src/components/CompanionStage',()=>({CompanionStage:()=>null}));
vi.mock('../src/components/ParentHoldGate',()=>({ParentHoldGate:()=>null}));
vi.mock('../src/components/SupportPanel',()=>({SupportPanel:()=>null}));
vi.mock('../src/speech/say',()=>({hasTaiwanVoice:()=>voice.taiwan,say:vi.fn()}));
vi.mock('../src/speech/voice-library',()=>({hasVivianVoice:voice.recorded}));
let dom:JSDOM|undefined,root:Root|undefined;
let synth:EventTarget;
let Home:typeof import('../src/screens/Home').Home;
const note=()=>document.querySelector('[data-testid="voice-first-note"]');
const tick=async(ms:number)=>act(async()=>{vi.advanceTimersByTime(ms);});
const signal=async()=>act(async()=>{synth.dispatchEvent(new dom!.window.Event('voiceschanged'));});
const dismiss=()=>act(()=>(document.querySelector('[data-testid="voice-note-dismiss"]') as HTMLButtonElement).click());
async function mount(){
 root=createRoot(document.getElementById('root')!);
 await act(async()=>root!.render(React.createElement(Home,{
  index:{grades:[],versions:[]} as any,progress:emptyProgress(),onOpenParent:vi.fn(),onOpenLesson:vi.fn(),
  onOpenLockedGrade:vi.fn(),onOpenSettings:vi.fn(),onOpenAbout:vi.fn(),onConfirmSupport:vi.fn(),
 })));
}
async function open(taiwan=false,recorded=false,seen=false,qa=false){
 vi.resetModules();voice.taiwan=taiwan;voice.recorded.mockReset().mockResolvedValue(recorded);
 dom=new JSDOM('<div id="root"></div>',{url:qa?'https://example.test/?qa=1':'https://example.test/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
 for(const key of ['window','document','navigator','location','localStorage','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame']){
  vi.stubGlobal(key,key==='window'?dom.window:(dom.window as any)[key]);
 }
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
 synth=new dom.window.EventTarget();Object.defineProperty(dom.window,'speechSynthesis',{value:synth,configurable:true});
 vi.useFakeTimers();if(seen)localStorage.setItem('chinesewords-voice-note-seen','1');
 Home=(await import('../src/screens/Home')).Home;await mount();
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.restoreAllMocks();vi.useRealTimers();vi.unstubAllGlobals();root=undefined;dom=undefined;});
test('無老師錄音也無台灣語音才正常提示',async()=>{await open();await tick(800);expect(note()).not.toBeNull();dismiss();expect(note()).toBeNull();});
test.each([[true,false],[false,true]])('有台灣語音=%s／老師錄音=%s 不顯示提示',async(taiwan,recorded)=>{await open(taiwan,recorded);await tick(800);await signal();expect(note()).toBeNull();});
test('已關閉後同頁事件不觸發新錄音索引檢查或提示',async()=>{await open();await tick(800);expect(note()).not.toBeNull();dismiss();const n=voice.recorded.mock.calls.length;await signal();expect(note()).toBeNull();expect(voice.recorded).toHaveBeenCalledTimes(n);});
test('提早出現並關閉，800ms舊計時不可重開',async()=>{await open();await signal();expect(note()).not.toBeNull();dismiss();const n=voice.recorded.mock.calls.length;await tick(800);expect(note()).toBeNull();expect(voice.recorded).toHaveBeenCalledTimes(n);});
test('關閉前已發出，慢索引回來也不能復現',async()=>{
 await open();await signal();expect(note()).not.toBeNull();
 let resolve!: (value:boolean)=>void;voice.recorded.mockImplementationOnce(()=>new Promise(r=>{resolve=r;}));
 await signal();dismiss();await act(async()=>resolve(false));expect(note()).toBeNull();
});
test('儲存被拒絕仍能關閉，回首頁不重開',async()=>{
 await open();await signal();expect(note()).not.toBeNull();
 vi.spyOn(dom!.window.Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('storage denied');});
 dismiss();expect(note()).toBeNull();await act(async()=>root!.unmount());root=undefined;await mount();await tick(800);await signal();expect(note()).toBeNull();
});
test('已讀記號存在不發出偵測',async()=>{await open(false,false,true);await tick(800);await signal();expect(note()).toBeNull();expect(voice.recorded).not.toHaveBeenCalled();});

const key='chinesewords-voice-note-seen';
const otherDismiss=(k=key)=>localStorage.setItem(k,'1');
const storageNotice=(k=key)=>act(()=>window.dispatchEvent(new dom!.window.StorageEvent('storage',{key:k,newValue:'1',storageArea:localStorage})));
test('其他分頁關閉，已掛載的首頁立即隱藏',async()=>{
 await open();await tick(800);expect(note()).not.toBeNull();otherDismiss();storageNotice();expect(note()).toBeNull();
});
test('其他分頁先關閉，800ms偵測不得再請求錄音索引',async()=>{
 await open();otherDismiss();await tick(800);expect(note()).toBeNull();expect(voice.recorded).not.toHaveBeenCalled();
});
test('錄音索引等待中其他分頁已關閉，延遲回來時不可再顯示',async()=>{
 await open();let resolve!:(v:boolean)=>void;voice.recorded.mockImplementationOnce(()=>new Promise(r=>{resolve=r;}));
 await signal();otherDismiss();await act(async()=>resolve(false));expect(note()).toBeNull();
});
test('漏收storage時回前景立即隱藏原提示',async()=>{
 await open();await tick(800);expect(note()).not.toBeNull();otherDismiss();
 act(()=>document.dispatchEvent(new dom!.window.Event('visibilitychange')));expect(note()).toBeNull();
});
test('漏收storage時pageshow立即隱藏原提示',async()=>{
 await open();await tick(800);expect(note()).not.toBeNull();otherDismiss();
 act(()=>window.dispatchEvent(new dom!.window.Event('pageshow')));expect(note()).toBeNull();
});
test('QA 與正常版已讀隔離：只有同模式的通知才收起提示',async()=>{
 await open(false,false,false,true);await tick(800);expect(note()).not.toBeNull();
 otherDismiss();storageNotice();expect(note()).not.toBeNull();
 otherDismiss(key+'-qa');storageNotice(key+'-qa');expect(note()).toBeNull();
});
