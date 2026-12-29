import { afterEach, expect, test, vi } from 'vitest';
import { JSDOM, VirtualConsole } from 'jsdom';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { ClayWrite } from '../src/screens/ClayWrite';
import type { CharData } from '../src/data/types';
vi.mock('../src/speech/say', () => ({ say: vi.fn(), sayFeedback: vi.fn() }));
vi.mock('../src/fx/celebrate', () => ({ celebrate: vi.fn(), centerOf: () => ({x:0,y:0}) }));

let dom: JSDOM | undefined;
let root: Root | undefined;
const data = { char: 'ㄧ', say:'ㄧ', hanziWriter:{medians:[[[100,800],[900,800]]]} } as CharData;
const board=()=>document.querySelector('[data-testid="clay-board"]')!;
const svg=()=>board().querySelector('svg')!;
const progress=()=>Number(board().getAttribute('data-progress'));
async function open(){
 dom=new JSDOM('<div id="root"></div>',{url:'https://example.test/',virtualConsole:new VirtualConsole(),pretendToBeVisual:true});
 for(const key of ['window','document','navigator','location','localStorage','HTMLElement','Element','Event','MouseEvent','requestAnimationFrame','cancelAnimationFrame'])vi.stubGlobal(key,key==='window'?dom.window:(dom.window as any)[key]);
 vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,text:async()=>''})));vi.useFakeTimers();
 const onDone=vi.fn(),onMistake=vi.fn(),onCorrectStroke=vi.fn(),onInstruction=vi.fn();
 root=createRoot(document.getElementById('root')!);
 await act(async()=>root!.render(React.createElement(ClayWrite,{data,onDone,onMistake,onCorrectStroke,onInstruction})));
 vi.spyOn(svg(),'getBoundingClientRect').mockReturnValue({x:0,y:0,left:0,right:1024,top:0,bottom:1024,width:1024,height:1024,toJSON:()=>({})});
 return {onDone,onMistake,onCorrectStroke};
}
function pointer(type:string,x=100,y=100,id=1,primary=true,button=0){
 const event=new dom!.window.MouseEvent(type,{bubbles:true,clientX:x,clientY:y,button});
 Object.defineProperties(event,{pointerId:{value:id},isPrimary:{value:primary},pointerType:{value:'touch'}});
 act(()=>svg().dispatchEvent(event));
}
const tick=()=>act(()=>vi.advanceTimersByTime(800));
const finish=(id=1)=>{pointer('pointermove',900,100,id);tick()};
afterEach(async()=>{
 if(root)await act(async()=>root!.unmount());dom?.window.close();vi.useRealTimers();vi.restoreAllMocks();vi.unstubAllGlobals();root=undefined;dom=undefined;
});

test('推反提示只記一次，完成後保留在家長錯筆數',async()=>{
 const c=await open();pointer('pointerdown');pointer('pointermove',500,100);expect(progress()).toBe(400);
 pointer('pointermove',300,100);expect(board().getAttribute('data-state')).toBe('reverse');expect(c.onMistake).toHaveBeenCalledTimes(1);
 pointer('pointermove',200,100);expect(c.onMistake).toHaveBeenCalledTimes(1);expect(progress()).toBe(400);
 finish();expect(c.onDone).toHaveBeenCalledWith(1);expect(c.onDone).toHaveBeenCalledTimes(1);
});
test('恢復正向再推反，家長記錄兩次實際錯筆',async()=>{
 const c=await open();pointer('pointerdown');pointer('pointermove',500,100);pointer('pointermove',300,100);
 pointer('pointermove',650,100);expect(board().getAttribute('data-state')).toBe('ready');
 pointer('pointermove',450,100);expect(c.onMistake).toHaveBeenCalledTimes(2);
 finish();expect(c.onDone).toHaveBeenCalledWith(2);
});
test('正常一筆毫無錯誤，仍為零次錯筆',async()=>{
 const c=await open();pointer('pointerdown');finish();expect(c.onMistake).not.toHaveBeenCalled();expect(c.onDone).toHaveBeenCalledWith(0);
});
