import {afterEach,expect,test,vi} from 'vitest';
import {JSDOM,VirtualConsole} from 'jsdom';
import {readFileSync} from 'node:fs';
import React,{act} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import App from '../src/App';
vi.mock('../src/progress/foreground-time',()=>({trackForegroundTime:()=>()=>{}}));
vi.mock('../src/art/Art',()=>({Art:()=>null,ArtStars:()=>null,ScreenBg:()=>null,lessonArtId:()=>'',storyArtId:()=>''}));
vi.mock('../src/components/ParentFeedback',()=>({ParentFeedback:()=>null}));
vi.mock('../src/speech/say',async original=>({...await original<object>(),say:vi.fn(),stopSaying:vi.fn(),unlockSpeech:vi.fn(),sayCompanionLine:vi.fn(),hasTaiwanVoice:()=>true}));
vi.mock('../src/fx/celebrate',()=>({celebrate:vi.fn()}));
let dom:JSDOM|undefined;
let root:Root|undefined;
afterEach(async()=>{
 if(root) await act(async()=>root!.unmount());
 dom?.window.close();vi.restoreAllMocks();vi.unstubAllGlobals();
 root=undefined;dom=undefined;
});
test('錯置注音原音與代表詞的教材不進入字卡，回首頁重進恢復',async()=>{
 const index=JSON.parse(readFileSync('public/content/index.json','utf8'));
 const good=JSON.parse(readFileSync('public/content/bpmf-01.json','utf8'));
 const broken=structuredClone(good);
 broken.chars[0].say=broken.chars[1].say;
 for(const group of broken.quizzes) for(const q of group.items) {
   if(q.answer==='ㄅ') { q.say=broken.chars[0].say; q.art='蘋果'; }
 }
 const fetcher=vi.fn(async(url:string)=>{
   if(url.endsWith('index.json')) return new Response(JSON.stringify(index));
   if(url.endsWith('bpmf-01.json')) return new Response(JSON.stringify(fetcher.mock.calls.filter(c=>c[0].endsWith('bpmf-01.json')).length===1?broken:good));
   throw new Error('unexpected fixture request');
 });
 vi.stubGlobal('fetch',fetcher);
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/#/lesson/bpmf-01/char/%E3%84%85/image',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
 for(const k of ['window','document','navigator','location','history','localStorage','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame','scrollY']) vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
 vi.stubGlobal('__BUILD_TIME__','test');
 vi.spyOn(dom.window,'scrollTo').mockImplementation(()=>{});
 localStorage.setItem('bpmf-voice-note-seen','1');
 root=createRoot(document.getElementById('root')!);
 await act(async()=>root!.render(React.createElement(App)));
 const back=document.querySelector<HTMLButtonElement>('[data-testid="btn-error-home"]');
 expect(back).not.toBeNull();
 await act(async()=>back!.click());
 expect(location.hash).toMatch(/^#\/?$/);
 await act(async()=>document.querySelector<HTMLButtonElement>('[data-testid="lesson-card"][data-lesson="bpmf-01"]')!.click());
 expect(document.querySelector('.map-title')).not.toBeNull();
 expect(document.body.textContent).not.toContain('這一課還沒準備好');
 expect(fetcher.mock.calls.filter(c=>c[0].endsWith('bpmf-01.json'))).toHaveLength(2);
});
