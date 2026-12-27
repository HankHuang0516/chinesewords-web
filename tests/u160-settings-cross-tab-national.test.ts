import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React,{act} from 'react';
import { createRoot,type Root } from 'react-dom/client';

vi.mock('../src/data/load',async()=>{const {default:index}=await import('../public/content/index.json');return {loadIndex:async()=>index,loadLesson:async()=>{throw new Error('not fixture')}};});
vi.mock('../src/progress/foreground-time',()=>({trackForegroundTime:()=>()=>{}}));
vi.mock('../src/art/Art',async(io)=>({...await io<typeof import('../src/art/Art')>(),Art:()=>null,ArtStars:()=>null,ScreenBg:()=>null}));
vi.mock('../src/components/ParentFeedback',()=>({ParentFeedback:()=>null}));
vi.mock('../src/speech/voice-library',async(io)=>({...await io<typeof import('../src/speech/voice-library')>(),preloadVoice:()=>{},hasVivianVoice:async()=>true}));
vi.mock('../src/speech/say',async(io)=>({...await io<typeof import('../src/speech/say')>(),say:vi.fn(),sayFeedback:vi.fn(),sayWrongCard:vi.fn(),stopSaying:vi.fn(),unlockSpeech:vi.fn(),hasTaiwanVoice:()=>true}));
vi.mock('../src/speech/usePromptSpeech',()=>({usePromptSpeech:()=>{}}));
vi.mock('../src/fx/celebration-sound',()=>({playCelebrationSound:()=>{}}));
vi.mock('../src/support/events',async(io)=>({...await io<typeof import('../src/support/events')>(),maybeFirstComplete:()=>{},paySuccess:()=>{}}));
let root:Root|undefined,dom:JSDOM|undefined;
let settingsModule:typeof import('../src/settings/settings');
let speechModule:typeof import('../src/speech/say');
const key='chinesewords-settings';
const initial={version:1,zhuyin:true,voice:true,speed:'mid',volume:'loud',hand:'right',strokeSpeed:'mid'} as const;
let activeKey=key;
const read=(k=activeKey)=>JSON.parse(localStorage.getItem(k)!);
const get=(id:string)=>document.querySelector<HTMLButtonElement>(`[data-testid="${id}"]`)!;
async function open(qa=false){
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/'+(qa?'?qa=1':'')+'#/settings',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 for(const name of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','MutationObserver','requestAnimationFrame','cancelAnimationFrame','scrollY']){const v=name==='window'?dom.window:(dom.window as any)[name];vi.stubGlobal(name,typeof v==='function'&&['requestAnimationFrame','cancelAnimationFrame'].includes(name)?v.bind(dom.window):v);}
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('scrollTo',()=>{});vi.spyOn(dom.window,'scrollTo').mockImplementation(()=>{});
 Object.defineProperty(dom.window,'matchMedia',{value:(query:string)=>({matches:false,media:query,addEventListener:()=>{},removeEventListener:()=>{}})});
 vi.stubGlobal('getComputedStyle',dom.window.getComputedStyle.bind(dom.window));
 vi.stubGlobal('ResizeObserver',class{observe(){} unobserve(){} disconnect(){}});
 activeKey=qa?key+'-qa':key;
 localStorage.setItem(key,JSON.stringify(initial));
 if(qa)localStorage.setItem(activeKey,JSON.stringify({...initial,voice:false}));
 localStorage.setItem('chinesewords-voice-note-seen','1');
 vi.resetModules();
 settingsModule=await import('../src/settings/settings');speechModule=await import('../src/speech/say');
 const {default:App}=await import('../src/App');
 root=createRoot(document.getElementById('root')!);await act(async()=>root!.render(React.createElement(App)));
 expect(get('setting-voice')).toBeTruthy();
}
async function click(id:string){await act(async()=>get(id).click());}
async function remote(patch:Partial<typeof initial>|Record<string,unknown>,notify=true,k=activeKey){
 const oldValue=localStorage.getItem(k),newValue=JSON.stringify({...read(k),...patch});
 localStorage.setItem(k,newValue);
 if(notify)await act(async()=>window.dispatchEvent(new dom!.window.StorageEvent('storage',{key:k,oldValue,newValue,storageArea:localStorage})));
}
afterEach(async()=>{if(root)await act(async()=>root!.unmount());dom?.window.close();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined;});
test('國小本頁連續改音量和慣用手，兩個設定正常保留',async()=>{
 await open();await click('setting-volume-quiet');await click('setting-hand-left');
 expect(read()).toMatchObject({volume:'quiet',hand:'left'});
 expect(settingsModule.currentSettings()).toMatchObject({volume:'quiet',hand:'left'});
});
// qa-playbook issue #176 — regression fails on current base
test('另一分頁已關語音，通知後本頁UI及播放設定應同步且停止語音',async()=>{
 await open();vi.mocked(speechModule.stopSaying).mockClear();await remote({voice:false});
 console.log('remote voice off UI',get('setting-voice').getAttribute('aria-pressed'),'current',settingsModule.currentSettings().voice,'stop',vi.mocked(speechModule.stopSaying).mock.calls.length);
 expect(get('setting-voice').getAttribute('aria-pressed')).toBe('false');
 expect(settingsModule.currentSettings().voice).toBe(false);expect(speechModule.stopSaying).toHaveBeenCalled();
});
// qa-playbook issue #176 — regression fails on current base
test('舊頁改左手，不得把另一分頁已關語音及已降低音量覆蓋',async()=>{
 await open();await remote({voice:false,volume:'quiet'},false);await click('setting-hand-left');
 console.log('old hand edit',read());expect(read()).toMatchObject({voice:false,volume:'quiet',hand:'left'});
 expect(settingsModule.currentSettings()).toMatchObject({voice:false,volume:'quiet',hand:'left'});
});
// qa-playbook issue #176 — regression fails on current base
test('舊頁改注音，不得把另一分頁更新的筆順速度覆蓋',async()=>{
 await open();await remote({strokeSpeed:'slow'},false);await click('setting-zhuyin');
 console.log('old zhuyin edit',read());expect(read()).toMatchObject({strokeSpeed:'slow',zhuyin:false});
});
// qa-playbook issue #176 — regression fails on current base
test('設定讀取遭拒，不以過時資料覆蓋原語音音量',async()=>{
 await open();await remote({voice:false,volume:'quiet'},false);
 const proto=dom!.window.Storage.prototype,original=proto.getItem;let deny=true;
 vi.spyOn(proto,'getItem').mockImplementation(function(this:Storage,k:string){if(deny&&k===key)throw Error('read denied');return original.call(this,k);});
 await click('setting-hand-left');deny=false;
 console.log('read denial',read());expect(read()).toMatchObject({voice:false,volume:'quiet',hand:'right'});
 expect(get('setting-hand-left').getAttribute('aria-pressed')).toBe('false');
 expect(document.body.textContent).toContain('原有設定未變更');
});
test('QA模式只讀寫QA設定，正式設定的storage事件不改QA頁',async()=>{
 await open(true);expect(get('setting-voice').getAttribute('aria-pressed')).toBe('false');
 await remote({voice:true,volume:'quiet'},true,key);await click('setting-hand-left');
 expect(read(key)).toMatchObject({voice:true,volume:'quiet',hand:'right'});
 expect(read()).toMatchObject({voice:false,volume:'loud',hand:'left'});
 expect(settingsModule.currentSettings()).toMatchObject({voice:false,volume:'loud',hand:'left'});
});
// qa-playbook issue #176 — regression fails on current base
test('設定寫入遭拒，不假稱選項已保存，恢復後再操作可存',async()=>{
 await open();await remote({voice:false,volume:'quiet'},true);
 const proto=dom!.window.Storage.prototype,original=proto.setItem;let deny=true;
 vi.spyOn(proto,'setItem').mockImplementation(function(this:Storage,k:string,v:string){if(deny&&k===key)throw Error('write denied');return original.call(this,k,v);});
 await click('setting-hand-left');deny=false;
 console.log('write denial',read(),settingsModule.currentSettings().hand);
 expect(read()).toMatchObject({voice:false,volume:'quiet',hand:'right'});
 expect(get('setting-hand-left').getAttribute('aria-pressed')).toBe('false');
 expect(settingsModule.currentSettings().hand).toBe('right');
 expect(document.body.textContent).toContain('原有設定未變更');
 await click('setting-hand-left');expect(read()).toMatchObject({voice:false,volume:'quiet',hand:'left'});
});

test('國小恢復可見，在遲到 storage 前同步關語音及音量',async()=>{
 await open();vi.mocked(speechModule.stopSaying).mockClear();
 Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
 await act(async()=>document.dispatchEvent(new Event('visibilitychange')));
 await remote({voice:false,volume:'quiet'},false);
 Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});
 await act(async()=>document.dispatchEvent(new Event('visibilitychange')));
 expect(settingsModule.currentSettings()).toMatchObject({voice:false,volume:'quiet'});
 expect(get('setting-voice').getAttribute('aria-pressed')).toBe('false');
 expect(get('setting-volume-quiet').getAttribute('aria-pressed')).toBe('true');
 expect(speechModule.stopSaying).toHaveBeenCalledTimes(1);
});
test('國小 pageshow 恢復，語音關閉不等 storage 通知',async()=>{
 await open();vi.mocked(speechModule.stopSaying).mockClear();
 await remote({voice:false,strokeSpeed:'slow'},false);
 await act(async()=>window.dispatchEvent(new dom!.window.PageTransitionEvent('pageshow',{persisted:true})));
 expect(settingsModule.currentSettings()).toMatchObject({voice:false,strokeSpeed:'slow'});
 expect(get('setting-voice').getAttribute('aria-pressed')).toBe('false');
 expect(get('setting-stroke-speed-slow').getAttribute('aria-pressed')).toBe('true');
 expect(speechModule.stopSaying).toHaveBeenCalledTimes(1);
});
test('國小恢復可見時只讀最新慣用手，不回寫或中止開啟的語音',async()=>{
 await open();vi.mocked(speechModule.stopSaying).mockClear();
 await remote({hand:'left'},false);
 const writes=vi.spyOn(dom!.window.Storage.prototype,'setItem');
 await act(async()=>document.dispatchEvent(new Event('visibilitychange')));
 expect(settingsModule.currentSettings()).toMatchObject({voice:true,hand:'left'});
 expect(get('setting-hand-left').getAttribute('aria-pressed')).toBe('true');
 expect(speechModule.stopSaying).not.toHaveBeenCalled();
 expect(writes).not.toHaveBeenCalled();
});
test('國小 QA pageshow 僅重新讀取 QA 設定，不串入正式紀錄',async()=>{
 await open(true);
 await remote({voice:true,volume:'quiet'},false);
 await remote({voice:false,volume:'normal'},false,key);
 const writes=vi.spyOn(dom!.window.Storage.prototype,'setItem');
 await act(async()=>window.dispatchEvent(new dom!.window.PageTransitionEvent('pageshow',{persisted:true})));
 expect(settingsModule.currentSettings()).toMatchObject({voice:true,volume:'quiet'});
 expect(get('setting-voice').getAttribute('aria-pressed')).toBe('true');
 expect(get('setting-volume-quiet').getAttribute('aria-pressed')).toBe('true');
 expect(read(key)).toMatchObject({voice:false,volume:'normal'});
 expect(writes).not.toHaveBeenCalled();
});
