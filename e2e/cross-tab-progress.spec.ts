import { expect,test } from '@playwright/test';
import { existsSync,readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';
const bpmf=existsSync(new URL('../public/content/bpmf-01.json',import.meta.url));
const id=bpmf?'bpmf-01':'k1-01';
const key='chinesewords-progress'; // #634 App progress key is fixed; seed must match
const lesson=JSON.parse(readFileSync(new URL(`../public/content/${id}.json`,import.meta.url),'utf8')) as Lesson;
test('已打開的另一分頁只結算前景時間，不會清掉第一分頁新得的測驗星',async({context,page,baseURL})=>{
  const scratch=new URL('qa-seed',baseURL).href;
  await page.route(scratch,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>QA fixture</title>'}));
  await page.goto(scratch);
  const item={learnedAt:'2026-12-17T00:00:00Z',lastPracticedAt:'2026-12-17T00:00:00Z',writeCount:1,mistakes:0};
  await page.evaluate(({key,id,chars,item})=>{
    localStorage.setItem('chinesewords-voice-note-seen','1');
    localStorage.setItem(key,JSON.stringify({version:1,chars:{[id]:Object.fromEntries(chars.map(c=>[c,item]))},quizStars:{}}));
  },{key,id,chars:lesson.groups[0],item});
  const idle=await context.newPage();
  await idle.addInitScript(()=>{
    let visibility='visible';
    Object.defineProperty(document,'visibilityState',{get:()=>visibility,configurable:true});
    document.addEventListener('unit19vis',e=>{
      visibility=(e as CustomEvent<string>).detail;
      document.dispatchEvent(new Event('visibilitychange'));
    });
  });
  await idle.goto('./#/');
  await expect(idle.getByTestId('lesson-card').first()).toBeVisible();
  await idle.evaluate(()=>document.dispatchEvent(new CustomEvent('unit19vis',{detail:'hidden'})));
  await page.goto(`./#/lesson/${id}`);
  await page.getByTestId('quiz-station').first().click();
  for(const q of lesson.quizzes[0].items){
    await page.locator(`[data-testid=tile][data-char="${q.answer}"]`).click();
    await page.getByTestId('slot').first().click();
    await expect(page.getByTestId('btn-next')).toBeEnabled();
    await page.getByTestId('btn-next').click();
  }
  await expect(page.getByTestId('quiz-stars')).toHaveAttribute('data-stars','3');
  await page.close();
  const snapshot=()=>idle.evaluate(({key,id})=>{
    const p=JSON.parse(localStorage.getItem(key) || '{}');
    return {stars:p.quizStars?.[id]?.[0]??0, elapsed:p.totalSeconds??0};
  },{key,id});
  const prior=await snapshot();
  expect(prior.stars).toBe(3);
  await idle.evaluate(()=>document.dispatchEvent(new CustomEvent('unit19vis',{detail:'visible'})));
  await idle.waitForTimeout(1350);
  await idle.evaluate(()=>document.dispatchEvent(new CustomEvent('unit19vis',{detail:'hidden'})));
  await expect.poll(async()=> (await snapshot()).elapsed).not.toBe(prior.elapsed);
  const after=await snapshot();
  console.log(JSON.stringify({id,prior,after}));
  expect.soft(after.stars).toBe(3);
  expect(after.elapsed).toBeGreaterThan(prior.elapsed);
});

test('瀏覽器暫時拒絕讀取存檔，結算時間仍保留當前畫面的星數', async ({page})=>{
  await page.addInitScript(({k,id})=>{
    localStorage.setItem('chinesewords-voice-note-seen','1');
    localStorage.setItem(k,JSON.stringify({version:1,quizStars:{[id]:[3]}})); // #745 seed real lessonId; orphan stars not counted
    let visible=true;
    Object.defineProperty(document,'visibilityState',{get:()=>visible?'visible':'hidden',configurable:true});
    document.addEventListener('unit19vis',e=>{
      visible=(e as CustomEvent<boolean>).detail;
      document.dispatchEvent(new Event('visibilitychange'));
    });
  },{k:key,id});
  await page.goto('./#/');
  const total=page.getByTestId('home-quiz-stars');
  await expect(total).toContainText('3 顆星');
  const snapshot=()=>page.evaluate(k=>JSON.parse((localStorage as any)[k] ?? '{}'),key);
  const prior=await snapshot();
  await page.evaluate(k=>{
    const read=Storage.prototype.getItem;
    (window as any).__unit19RestoreRead=()=>{Storage.prototype.getItem=read;};
    Storage.prototype.getItem=function(name){
      if(name===k)throw new DOMException('Synthetic storage unavailable','SecurityError');
      return read.call(this,name);
    };
  },key);
  await page.waitForTimeout(1350);
  await page.evaluate(()=>document.dispatchEvent(new CustomEvent('unit19vis',{detail:false})));
  // A denied read may still permit setItem; do not overwrite an unseen
  // external snapshot. This formerly required an unsafe immediate write.
  expect(await snapshot()).toEqual(prior);
  await expect(total).toContainText('3 顆星');
  await page.evaluate(()=>{
    (window as any).__unit19RestoreRead();
    document.dispatchEvent(new CustomEvent('unit19vis',{detail:true}));
  });
  await page.waitForTimeout(1350);
  await page.evaluate(()=>document.dispatchEvent(new CustomEvent('unit19vis',{detail:false})));
  await expect.poll(async()=> (await snapshot()).totalSeconds ?? 0).toBeGreaterThanOrEqual((prior.totalSeconds ?? 0)+2);
  expect((await snapshot()).quizStars[id][0]).toBe(3);
  await expect(total).toContainText('3 顆星');
});

test('拒讀時未收到外頁新資料通知不得覆寫，恢復後以新紀錄結算', async ({page})=>{
  await page.addInitScript(({k,id})=>{
    localStorage.setItem('chinesewords-voice-note-seen','1');
    localStorage.setItem(k,JSON.stringify({version:1,quizStars:{[id]:[3]},totalSeconds:120}));
    let visible=true;
    Object.defineProperty(document,'visibilityState',{get:()=>visible?'visible':'hidden',configurable:true});
    document.addEventListener('unit19vis',e=>{
      visible=(e as CustomEvent<boolean>).detail;
      document.dispatchEvent(new Event('visibilitychange'));
    });
  },{k:key,id});
  await page.goto('./#/');
  const total=page.getByTestId('home-quiz-stars');
  await expect(total).toContainText('3 顆星');
  const fresh={version:1,quizStars:{[id]:[1]},totalSeconds:300};
  await page.evaluate(({k,fresh})=>{
    // Simulate an authoritative external write whose storage event has not
    // arrived at this tab yet. Test-only synthetic state, no production I/O.
    localStorage.setItem(k,JSON.stringify(fresh));
    const read=Storage.prototype.getItem;
    (window as any).__unit19RestoreRead=()=>{Storage.prototype.getItem=read;};
    Storage.prototype.getItem=function(name){
      if(name===k)throw new DOMException('Synthetic storage unavailable','SecurityError');
      return read.call(this,name);
    };
  },{k:key,fresh});
  await page.waitForTimeout(1350);
  await page.evaluate(()=>document.dispatchEvent(new CustomEvent('unit19vis',{detail:false})));
  const snapshot=()=>page.evaluate(k=>JSON.parse((localStorage as any)[k] ?? '{}'),key);
  expect(await snapshot()).toEqual(fresh);
  await page.evaluate(()=>{
    (window as any).__unit19RestoreRead();
    document.dispatchEvent(new CustomEvent('unit19vis',{detail:true}));
  });
  await expect(total).toContainText('1 顆星');
  await page.waitForTimeout(1350);
  await page.evaluate(()=>document.dispatchEvent(new CustomEvent('unit19vis',{detail:false})));
  await expect.poll(async()=> (await snapshot()).totalSeconds ?? 0).toBeGreaterThanOrEqual(301);
  expect((await snapshot()).quizStars[id][0]).toBe(1);
});
