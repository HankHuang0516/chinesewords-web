import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createSession } from '../src/exam-review/review';
import type { Lesson } from '../src/data/types';
import { drawOnDictationBoard } from './write-character';

const SESSION='chinesewords-exam-review-session-qa';
const PROGRESS='chinesewords-progress-qa';
const SETTINGS='chinesewords-exam-review-settings-qa';
const lesson = JSON.parse(readFileSync('public/content/k1-00.json','utf8')) as Lesson;
const first='一';
const settings={ranges:{},grade6Lesson9:true,customLessons:{'kangxuan|1|上':[0,2]}};

async function readExam(page:Page) {
  return page.evaluate(({p,s})=>{
    const progress=JSON.parse(localStorage.getItem(p)??'{}');
    return progress.examSession !== undefined ? progress.examSession : JSON.parse(localStorage.getItem(s)??'null');
  },{p:PROGRESS,s:SESSION});
}
async function writeOne(page:Page) {
  const session=createSession('kangxuan',1,'上','custom',{from:0,to:0},
    ['一','二','三'].map(char=>({char,lessonId:'k1-00',lesson:0})),42,[0]);
  session.queue=['一','二','三'];
  await page.addInitScript(({session,settings,sessionKey,progressKey,settingsKey})=>{
    if(sessionStorage.getItem('exam-parent-fixture'))return;
    sessionStorage.setItem('exam-parent-fixture','1');
    localStorage.setItem('chinesewords-voice-note-seen','1');
    localStorage.setItem(sessionKey,JSON.stringify(session));
    localStorage.setItem(settingsKey,JSON.stringify(settings));
    localStorage.setItem(progressKey,JSON.stringify({version:1,chars:{},quizStars:{'k1-00':[3,2]},quizMistakes:[],storyRead:{},totalSeconds:120,supporterConfirmed:true}));
  },{session,settings,sessionKey:SESSION,progressKey:PROGRESS,settingsKey:SETTINGS});
  await page.goto('./?qa=1#/exam-review');
  await page.getByTestId('exam-resume').click();
  await expect(page.getByTestId('dictation-board')).toBeVisible();
  await drawOnDictationBoard(page,lesson.chars.find(c=>c.char===first)!);
  await page.getByTestId('btn-dictation-submit').click();
  await expect(page.getByTestId('dictation-score')).toBeVisible();
  const scored=await readExam(page);
  expect(scored.cursor).toBe(1);
  expect(scored.records[first].first).toBeGreaterThanOrEqual(60);
  await page.getByTestId('btn-dictation-back').click();
  await expect(page.getByTestId('exam-resume')).toContainText('寫到 1/3');
  await page.getByTestId('btn-exam-back').click();
  await expect(page.getByTestId('exam-review-banner')).toBeVisible();
  const gate=page.getByTestId('btn-parent');
  await gate.scrollIntoViewIfNeeded();
  await gate.hover();
  await page.mouse.down();
  await expect(page.getByRole('heading',{name:/家長頁$/})).toBeVisible();
  await page.mouse.up();
  return scored;
}

test('取消清除保留總複習進度、家長設定與福利社狀態',async({page})=>{
  const scored=await writeOne(page);
  await page.getByTestId('btn-clear-progress').click();
  await expect(page.getByText('確定要清除全部進度嗎？星星和紀錄都會不見。')).toBeVisible();
  await page.getByRole('button',{name:'不要',exact:true}).click();
  expect(await readExam(page)).toEqual(scored);
  await page.reload();
  expect(await readExam(page)).toEqual(scored);
  expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)??'null'),SETTINGS)).toEqual(settings);
  expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)??'{}').supporterConfirmed,PROGRESS)).toBe(true);
  console.log('cancel preserved session cursor',scored.cursor);
});
// qa-playbook issue #168
test('家長確定清除全部學習進度後，舊的總複習不得出現繼續上次進度',async({page})=>{
  const scored=await writeOne(page);
  await page.evaluate(({session,progress})=>{
    localStorage.setItem('chinesewords-exam-review-session',JSON.stringify(session));
    localStorage.setItem('chinesewords-progress',JSON.stringify(progress));
  },{session:scored,progress:{version:1,quizStars:{'k1-00':[1]}}});
  await page.getByTestId('btn-clear-progress').click();
  await page.getByTestId('btn-clear-confirm').click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await page.reload();
  const state=await page.evaluate(({p,s})=>({progress:JSON.parse(localStorage.getItem(p)??'null'),settings:JSON.parse(localStorage.getItem(s)??'null')}),{p:PROGRESS,s:SETTINGS});
  expect(state.progress.quizStars).toEqual({});
  expect(state.progress.supporterConfirmed).toBe(true);
  expect(state.settings).toEqual(settings);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('chinesewords-exam-review-session')??'null'))).toEqual(scored);
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('chinesewords-progress')??'null').quizStars)).toEqual({'k1-00':[1]});
  await page.goto('./?qa=1#/exam-review');
  const resume=page.getByTestId('exam-resume');
  const after=await readExam(page);
  console.log('confirmed clear: before cursor',scored.cursor,'after cursor',after?.cursor,'resume',await resume.count(),'stars',JSON.stringify(state.progress.quizStars));
  expect.soft(await resume.count(),'確認清除全部進度後沒有舊的續寫按鈕').toBe(0);
  expect(after,'確認清除全部進度後不能保留舊總複習成績').toBeNull();
});
// qa-playbook issue #168
test('家長匯出及新裝置匯入後，已寫的總複習成績與續寫位置仍可還原',async({page,browser})=>{
  const scored=await writeOne(page);
  const p=page.waitForEvent('download');
  await page.getByRole('button',{name:'匯出進度',exact:true}).click();
  const download=await p;
  const file=await download.path();
  expect(file).toBeTruthy();
  const data=JSON.parse(readFileSync(file!,'utf8'));
  const context=await browser.newContext({baseURL:new URL('./',page.url()).href});
  try {
    const fresh=await context.newPage();
    await fresh.addInitScript(()=>localStorage.setItem('chinesewords-voice-note-seen','1'));
    await fresh.goto('./?qa=1#/parent');
    await fresh.locator('input[type=file]').setInputFiles(file!);
    await fresh.getByRole('button',{name:'確認匯入'}).click();
    await expect(fresh.getByText('已匯入學習進度。')).toBeVisible();
    await fresh.goto('./?qa=1#/exam-review');
    const imported=await readExam(fresh);
    const count=await fresh.getByTestId('exam-resume').count();
    const importedStars=await fresh.evaluate(key=>JSON.parse(localStorage.getItem(key)??'{}').quizStars,PROGRESS);
    expect(importedStars).toEqual({'k1-00':[3,2]});
    console.log('backup keys',Object.keys(data).join(','),'before cursor',scored.cursor,'restored cursor',imported?.cursor,'resume',count);
    expect.soft(count,'新裝置匯入後可接著上次總複習').toBe(1);
    expect(imported,'匯出/匯入不可遺失總複習分數').toEqual(scored);
  } finally {await context.close();}
});

test('拒寫的清除與匯入均不動原成績、原有星星或報成功',async({page})=>{
  const scored=await writeOne(page);
  const old=await page.evaluate(key=>localStorage.getItem(key),PROGRESS);
  await page.evaluate(key=>{
    const native=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k===key) throw new DOMException('test storage denied','QuotaExceededError');
      return native.call(this,k,v);
    };
  },PROGRESS);
  await page.getByTestId('btn-clear-progress').click();
  await page.getByTestId('btn-clear-confirm').click();
  await expect(page.getByText('無法儲存，進度未清除。')).toBeVisible();
  expect(await readExam(page)).toEqual(scored);
  await page.getByRole('button',{name:'不要',exact:true}).click();
  await page.locator('input[type=file]').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,quizStars:{test:[1]}}))});
  await page.getByRole('button',{name:'確認匯入'}).click();
  await expect(page.getByText('瀏覽器無法儲存這份進度，原有紀錄未變更。')).toBeVisible();
  expect(await page.evaluate(key=>localStorage.getItem(key),PROGRESS)).toBe(old);
  expect(await readExam(page)).toEqual(scored);
  expect(await page.getByText('已匯入學習進度。').count()).toBe(0);
  await page.getByRole('button',{name:'不要匯入'}).click();
  const exported=page.waitForEvent('download');
  await page.getByRole('button',{name:'匯出進度',exact:true}).click();
  const file=await (await exported).path();
  const backup=JSON.parse(readFileSync(file!,'utf8'));
  expect(backup.examSession).toEqual(scored);
  expect(backup.quizStars).toEqual({'k1-00':[3,2]});
  console.log('denied clear/import: original envelope unchanged');
});

test('匯入沒有總複習欄位的舊版備份，取代本機舊考卷；損壞考卷不得確認匯入',async({page})=>{
  const scored=await writeOne(page);
  await page.locator('input[type=file]').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,examSession:{...scored,cursor:99}}))});
  await expect(page.getByText('這不是可讀取的學習進度檔，沒有匯入。')).toBeVisible();
  await expect(page.getByRole('button',{name:'確認匯入'})).toHaveCount(0);
  expect(await readExam(page)).toEqual(scored);
  await page.locator('input[type=file]').setInputFiles({name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,quizStars:{'k1-00':[1]},supporterConfirmed:true}))});
  await page.getByRole('button',{name:'確認匯入'}).click();
  await expect(page.getByText('已匯入學習進度。')).toBeVisible();
  await page.reload();
  expect(await readExam(page)).toBeNull();
  expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)??'{}').quizStars,PROGRESS)).toEqual({'k1-00':[1]});
  await page.goto('./?qa=1#/exam-review');
  await expect(page.getByTestId('exam-resume')).toHaveCount(0);
  console.log('legacy backup replaces exam, invalid backup refused');
});

for (const denyRead of [false,true]) test(`家長在另一分頁清除後，舊考卷交卷不能復活已清除的成績（拒讀=${denyRead}）`,async({page,context})=>{
  await writeOne(page);
  const old=await context.newPage();
  try {
    await old.goto('./?qa=1#/exam-review');
    await old.getByTestId('exam-resume').click();
    await expect(old.getByTestId('dictation-board')).toBeVisible();
    await page.bringToFront();
    await page.getByTestId('btn-clear-progress').click();
    await page.getByTestId('btn-clear-confirm').click();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await old.bringToFront();
    if(denyRead) await old.evaluate(key=>{
      const native=Storage.prototype.getItem;
      Storage.prototype.getItem=function(k){if(k===key) throw new Error('test read denied'); return native.call(this,k);};
    },PROGRESS);
    await drawOnDictationBoard(old,lesson.chars.find(c=>c.char==='二')!);
    await old.getByTestId('btn-dictation-submit').click();
    await expect(old.getByTestId('exam-select')).toBeVisible();
    await expect(old.getByText('學習進度已更新或暫時無法讀取，請選擇目前的進度。')).toBeVisible();
    if(denyRead) await old.reload();
    await expect(old.getByTestId('exam-resume')).toHaveCount(0);
    expect(await readExam(old)).toBeNull();
    expect(await old.evaluate(key=>JSON.parse(localStorage.getItem(key)??'{}').quizStars,PROGRESS)).toEqual({});
    console.log('stale tab submit refused, cleared session stays null');
  } finally {await old.close();}
});

test('舊分開存檔可直接匯出；遷移拒寫時不移除舊考卷，成功才清理',async({page})=>{
  const original=createSession('kangxuan',1,'上','final',{from:0,to:0},
    ['一'].map(char=>({char,lessonId:'k1-00',lesson:0})),42);
  await page.addInitScript(({s,p,session})=>{
    if(sessionStorage.getItem('legacy-seeded'))return;
    sessionStorage.setItem('legacy-seeded','1');
    localStorage.setItem('chinesewords-voice-note-seen','1');
    localStorage.setItem(s,JSON.stringify(session));
    localStorage.setItem(p,JSON.stringify({version:1,quizStars:{'k1-00':[3]}}));
    const native=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k===p) throw new DOMException('test storage denied','QuotaExceededError');
      return native.call(this,k,v);
    };
  },{s:SESSION,p:PROGRESS,session:original});
  await page.goto('./?qa=1#/parent');
  const output=page.waitForEvent('download');
  await page.getByRole('button',{name:'匯出進度',exact:true}).click();
  const file=await (await output).path();
  expect(JSON.parse(readFileSync(file!,'utf8')).examSession).toEqual(original);
  expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)??'{}').examSession,PROGRESS)).toBeUndefined();
  expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)??'null'),SESSION)).toEqual(original);
  await page.getByTestId('btn-clear-progress').click();
  await page.getByTestId('btn-clear-confirm').click();
  await expect(page.getByText('無法儲存，進度未清除。')).toBeVisible();
  expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)??'null'),SESSION)).toEqual(original);
  await page.reload(); // no new seed; normal writes are available
  await page.getByTestId('btn-clear-progress').click();
  await page.getByTestId('btn-clear-confirm').click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  expect(await page.evaluate(key=>localStorage.getItem(key),SESSION)).toBeNull();
  expect(await readExam(page)).toBeNull();
  console.log('legacy direct export preserved, failed write kept old key, confirmed clear retired key');
});
