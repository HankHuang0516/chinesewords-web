import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';
import { emptyProgress, markLearned } from '../src/progress/progress';

const key = 'chinesewords-progress';
function seed() {
  let progress=emptyProgress();
  const lesson=JSON.parse(readFileSync('public/content/k1-01.json','utf8')) as Lesson;
  for(const {char} of lesson.chars) progress=markLearned(progress,lesson.id,char);
  for(const id of ['k1-03','k1-04','k1-05','k1-06','k1b-01','k1b-02']) progress.quizStars[id]=[3,3];
  progress.quizStars['k1b-03']=[3];
  return progress;
}
async function visibilityFixture(page:Page) {
  await page.addInitScript(()=>{
    let visible=false;
    Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>visible?'visible':'hidden'});
    document.addEventListener('qa-progress-visibility',e=>{
      visible=(e as CustomEvent<boolean>).detail;
      document.dispatchEvent(new Event('visibilitychange'));
    });
  });
}
const resume=(page:Page)=>page.evaluate(()=>document.dispatchEvent(new CustomEvent('qa-progress-visibility',{detail:true})));
async function setup(page:Page,baseURL:string|undefined) {
  const old=seed();
  const url=new URL('qa-national-progress-seed',baseURL).href;
  await page.route(url,route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>QA</title>'}));
  await page.goto(url);
  await page.evaluate(({key,old})=>{localStorage.setItem(key,JSON.stringify(old));localStorage.setItem('chinesewords-voice-note-seen','1');},{key,old});
  return old;
}
test('國小跨分頁匯入：首頁立即反映42星及未學課鎖定',async({page,context,baseURL})=>{
  const old=await setup(page,baseURL);
  const replacement=structuredClone(old);replacement.quizStars['k1b-03']=[3,3];
  const stale=await context.newPage();await visibilityFixture(stale);
  await stale.goto('./#/');
  const stars=stale.getByTestId('home-quiz-stars'),newCard=stale.locator('[data-lesson="k1-00"]');
  await expect(stars).toContainText('39 顆星');
  await expect(newCard).toHaveAttribute('data-support-locked','false');
  await page.goto('./#/parent');
  await page.locator('input[type=file]').setInputFiles({name:'qa-backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(replacement))});
  await page.getByRole('button',{name:'確認匯入',exact:true}).click();
  await expect(page.getByText('已匯入學習進度。')).toBeVisible();
  await resume(stale);
  expect(await stale.evaluate(key=>JSON.parse(localStorage.getItem(key)!).quizStars['k1b-03'],key)).toEqual([3,3]);
  console.log('storage stars 42, home UI',await stars.textContent(),'new card locked',await newCard.getAttribute('data-support-locked'));
  if(process.env.QA_SHOTS) await stale.screenshot({path:process.env.QA_SHOTS+'/import.jpg',type:'jpeg',quality:75,animations:'disabled'});
  await expect(stars).toContainText('42 顆星',{timeout:1200});
  await expect(newCard).toHaveAttribute('data-support-locked','true',{timeout:1200});
  await expect(stale.locator('[data-lesson="k1-01"]')).toHaveAttribute('data-support-locked','false');
});
test('國小跨分頁清除：地圖即時還原未學與測驗鎖定',async({page,context,baseURL})=>{
  await setup(page,baseURL);
  const stale=await context.newPage();await visibilityFixture(stale);
  await stale.goto('./#/lesson/k1-01');
  const station=stale.getByTestId('station').first(),quiz=stale.getByTestId('quiz-station').first();
  await expect(station).toHaveAttribute('data-state','learned');
  await expect(quiz).not.toHaveAttribute('data-state','locked');
  await page.goto('./#/parent');
  await page.getByTestId('btn-clear-progress').click();
  await page.getByTestId('btn-clear-confirm').click();
  await expect.poll(()=>page.evaluate(key=>Object.keys(JSON.parse(localStorage.getItem(key)!).chars).length,key)).toBe(0);
  await resume(stale);
  console.log('storage chars empty, map station',await station.getAttribute('data-state'),'quiz',await quiz.getAttribute('data-state'));
  if(process.env.QA_SHOTS) await stale.screenshot({path:process.env.QA_SHOTS+'/clear.jpg',type:'jpeg',quality:75,animations:'disabled'});
  await expect(station).not.toHaveAttribute('data-state','learned',{timeout:1200});
  await expect(quiz).toHaveAttribute('data-state','locked',{timeout:1200});
});
