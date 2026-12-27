import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';
import type { Progress } from '../src/progress/progress';

const key = 'bpmf-progress';
const learnedAt = '2026-12-20T00:00:00Z';
const learned = { learnedAt, lastPracticedAt: learnedAt, writeCount: 1, mistakes: 0 };
function seed(): Progress {
  const p: Progress = {version:1,chars:{},quizStars:{},quizMistakes:[],storyRead:{},totalSeconds:0};
  for(let n=1;n<=7;n++){
    const lesson=JSON.parse(readFileSync('public/content/bpmf-0'+n+'.json','utf8')) as Lesson;
    p.chars[lesson.id]=Object.fromEntries(lesson.groups[0].map(char=>[char,learned]));
    p.quizStars[lesson.id]=[3,...Array<number>(9).fill(0), n===7?0:3];
  }
  return p;
}
async function visibilityFixture(page: Page) {
  await page.addInitScript(() => {
    let visible=false;
    Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>visible?'visible':'hidden'});
    document.addEventListener('qa-progress-visibility',e=>{
      visible=(e as CustomEvent<boolean>).detail;
      document.dispatchEvent(new Event('visibilitychange'));
    });
  });
}
const setVisible=(page:Page,visible:boolean)=>page.evaluate(visible=>document.dispatchEvent(new CustomEvent('qa-progress-visibility',{detail:visible})),visible);
test('跨分頁匯入：首頁立即反映星數及未學課狀態，不等十秒計時',async({page,context,baseURL})=>{
  const old=seed();
  const replacement=structuredClone(old); replacement.quizStars['bpmf-07'][10]=3;
  const setup=new URL('qa-progress-seed',baseURL).href;
  await page.route(setup,route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>QA</title>'}));
  await page.goto(setup);
  await page.evaluate(({key,old})=>{localStorage.setItem(key,JSON.stringify(old));localStorage.setItem('bpmf-voice-note-seen','1');},{key,old});
  const stale=await context.newPage();
  await visibilityFixture(stale);
  await stale.goto('./#/');
  const stars=stale.getByTestId('home-quiz-stars');
  const newCard=stale.locator('[data-testid=lesson-card][data-lesson=bpmf-09]');
  await expect(stars).toContainText('39 顆星');
  await expect(newCard).toHaveAttribute('data-support-locked','false');
  await page.goto('./#/parent');
  await page.getByLabel('匯入進度').setInputFiles({name:'qa-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(replacement))});
  await page.getByRole('group',{name:'確認匯入'}).getByRole('button',{name:'確認匯入',exact:true}).click();
  await expect(page.getByText('已匯入學習進度。')).toBeVisible();
  await setVisible(stale,true);
  const latest=await stale.evaluate(key=>JSON.parse(localStorage.getItem(key)!),key);
  expect(latest.quizStars['bpmf-07'][10]).toBe(3);
  console.log('storage picture stars',latest.quizStars['bpmf-07'][10],'home UI',await stars.textContent(),'new card locked',await newCard.getAttribute('data-support-locked'));
  if(process.env.QA_SHOTS) await stale.screenshot({path:process.env.QA_SHOTS+'/import.jpg',type:'jpeg',quality:75,animations:'disabled'});
  await expect(stars).toContainText('42 顆星',{timeout:1200});
  await expect(newCard).toHaveAttribute('data-support-locked','true',{timeout:1200});
  await expect(stale.locator('[data-testid=lesson-card][data-lesson=bpmf-07]')).toHaveAttribute('data-support-locked','false');
  await newCard.tap();
  await expect(stale.getByTestId('support-panel')).toBeVisible();
});

test('跨分頁清除：舊地圖立即恢復未學、測驗鎖定，不等十秒計時',async({page,context,baseURL})=>{
  const old=seed();
  const setup=new URL('qa-progress-clear-seed',baseURL).href;
  await page.route(setup,route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>QA</title>'}));
  await page.goto(setup);
  await page.evaluate(({key,old})=>{localStorage.setItem(key,JSON.stringify(old));localStorage.setItem('bpmf-voice-note-seen','1');},{key,old});
  const stale=await context.newPage();
  await visibilityFixture(stale);
  await stale.goto('./#/lesson/bpmf-01');
  await expect(stale.getByTestId('station').first()).toHaveAttribute('data-state','learned');
  await expect(stale.getByTestId('quiz-station')).not.toHaveAttribute('data-state','locked');
  await page.goto('./#/parent');
  await page.getByRole('button',{name:'清除進度',exact:true}).click();
  await page.getByRole('button',{name:'確定清除',exact:true}).click();
  await expect.poll(()=>page.evaluate(key=>Object.keys(JSON.parse(localStorage.getItem(key)!).chars).length,key)).toBe(0);
  await setVisible(stale,true);
  console.log('after clear first station',await stale.getByTestId('station').first().getAttribute('data-state'),'quiz',await stale.getByTestId('quiz-station').getAttribute('data-state'));
  if(process.env.QA_SHOTS) await stale.screenshot({path:process.env.QA_SHOTS+'/clear.jpg',type:'jpeg',quality:75,animations:'disabled'});
  await expect(stale.getByTestId('station').first()).not.toHaveAttribute('data-state','learned',{timeout:1200});
  await expect(stale.getByTestId('quiz-station')).toHaveAttribute('data-state','locked',{timeout:1200});
});
