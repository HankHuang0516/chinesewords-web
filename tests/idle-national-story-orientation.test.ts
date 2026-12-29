import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Storybook } from '../src/screens/Storybook';
import { say, stopSaying } from '../src/speech/say';
import type { Lesson } from '../src/data/types';
vi.mock('../src/art/Art',()=>({Art:()=>null,ArtStars:()=>null,storyArtId:()=>'',ScreenBg:()=>null}));
vi.mock('../src/speech/say',()=>({say:vi.fn(),sayFeedback:vi.fn(),stopSaying:vi.fn()}));
vi.mock('../src/speech/voice-library',()=>({preloadNextVoice:vi.fn()}));
vi.mock('../src/components/StoryText',()=>({StoryText:()=>null}));
vi.mock('../src/components/CompanionStage',()=>({CompanionStage:()=>null}));
vi.mock('../src/components/MascotReaction',()=>({MascotReaction:()=>null}));
vi.mock('../src/components/Stars',()=>({StarBurst:()=>null}));
vi.mock('../src/components/GestureGuide',()=>({GestureGuide:()=>null}));
vi.mock('../src/share/share-card',()=>({downloadShareCard:()=>''}));
vi.mock('../src/fx/celebration-sound',()=>({playCelebrationSound:()=>{}}));
vi.mock('../src/fx/celebrate',()=>({celebrate:()=>{}}));
let dom:JSDOM|undefined,root:Root|undefined,sideways=false;
const lesson={id:'qa-story',title:'測試故事',lesson:1,story:{title:'測試故事',pages:[{text:'甲',ruby:[{c:'甲',z:null}]},{text:'乙',ruby:[{c:'乙',z:null}]}]}} as unknown as Lesson;
function modal(){const d=document.createElement('dialog');d.className='orientation-notice';d.open=true;document.body.append(d);return d;}
async function open(completedView=false){
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/',pretendToBeVisual:true,virtualConsole:new VirtualConsole()});
 for(const k of ['window','document','navigator','location','localStorage','HTMLElement','Element','Event','MouseEvent'])vi.stubGlobal(k,k==='window'?dom.window:(dom.window as any)[k]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);sideways=false;vi.clearAllMocks();
 dom.window.matchMedia=(query:string)=>({get matches(){return sideways&&query.includes('landscape');},addEventListener(){},removeEventListener(){}}) as unknown as MediaQueryList;
 root=createRoot(document.getElementById('root')!);
 await act(async()=>root!.render(React.createElement(Storybook,{lesson,guidesSeen:{'story:qa-story':true},onGuideSeen:vi.fn(),onBack:vi.fn(),onRead:vi.fn(),completedView,onShowCompletion:vi.fn(),onHome:vi.fn()})));
}
const leave=()=>act(()=>root!.render(null));
afterEach(async()=>{if(root)await act(async()=>root!.unmount());root=undefined;dom?.window.close();dom=undefined;vi.unstubAllGlobals();});
test('橫放後故事書卸載不得中斷轉直提示',async()=>{await open();expect(say).toHaveBeenCalled();sideways=true;modal();leave();expect(stopSaying).not.toHaveBeenCalled();});
test('媒體已直放但提示視窗尚未關閉，故事書卸載不得中斷提示',async()=>{await open();modal();leave();expect(stopSaying).not.toHaveBeenCalled();});
test('課程完成頁卸載不得中止橫放提示',async()=>{await open(true);sideways=true;leave();expect(stopSaying).not.toHaveBeenCalled();});
test('直放關閉故事書仍停止朗讀',async()=>{await open();leave();expect(stopSaying).toHaveBeenCalledTimes(1);});
