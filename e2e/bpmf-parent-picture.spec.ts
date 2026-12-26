import { expect, test } from '@playwright/test';
import type { Progress } from '../src/progress/progress';
import type { Lesson } from '../src/data/types';
import { readFileSync } from 'node:fs';
import { pictureTarget, returnPictureResult } from './bpmf-picture-target';

const id = 'bpmf-06';
const lesson = JSON.parse(readFileSync('public/content/bpmf-06.json', 'utf8')) as Lesson;

test('圖卡複習實際答錯，重開家長頁仍可看見兩種錯題與圖卡星數', async ({page, context, baseURL}) => {
  const scratch = new URL('qa-fixture-parent', baseURL).href;
  await page.route(scratch, route => route.fulfill({ contentType:'text/html', body:'<!doctype html><title>Fixture</title>' }));
  await page.goto(scratch);
  const group = ['ㄜ','ㄟ','ㄒ','ㄔ'];
  await page.evaluate(({id,group}) => {
    const c = {learnedAt:'2026-12-18T00:00:00Z',lastPracticedAt:'2026-12-18T00:00:00Z',writeCount:1,mistakes:0};
    localStorage.setItem('bpmf-progress', JSON.stringify({version:1,chars:{[id]:Object.fromEntries(group.map(g=>[g,c]))},
      quizStars:{[id]:[3],'bpmf-05':[2]},
      quizMistakes:[{lessonId:id,quizIndex:0,itemIndex:0,chose:'ㄒ',at:'2026-12-18T00:00:00Z'}]}));
  }, {id,group});
  await page.goto('./#/lesson/'+id);
  await page.getByTestId('picquiz-station').first().click();
  const firstWrong: { char: string; label: string; kind: string; index: number }[] = [];
  const seen = new Set<string>();
  for(let index=0; index<group.length*2; index++){
    const target = await pictureTarget(page, lesson);
    expect(seen.has(target.key)).toBe(false); seen.add(target.key);
    const next = page.getByTestId('btn-picquiz-next');
    await expect(next).toBeDisabled();
    const correct = page.locator(`[data-testid=picquiz-option][data-char="${target.char}"]`);
    if(target.char === group[0]){
      const wrong = page.locator(`[data-testid=picquiz-option]:not([data-char="${target.char}"])`).first();
      firstWrong.push({char:(await wrong.getAttribute('data-char'))!, label:(await wrong.getAttribute('aria-label'))!, kind:target.kind, index});
      await wrong.click();
      await expect(next).toBeDisabled();
    }
    await correct.click();
    await expect(next).toBeEnabled();
    await next.click();
  }
  expect(seen.size).toBe(group.length*2);
  expect(firstWrong.map(m=>m.kind).sort()).toEqual(['看圖找符號','聽音選圖'].sort());
  await returnPictureResult(page,id,2);
  await expect(page.getByTestId('picquiz-station')).toHaveAttribute('data-state','done');
  const raw = await page.evaluate(()=>JSON.parse(localStorage.getItem('bpmf-progress')!) as Progress);
  console.log(JSON.stringify({scores:raw.quizStars[id],pictureMistakes:raw.quizMistakes.filter(m=>m.quizIndex===10)}));
  expect(raw.quizStars[id][0]).toBe(3);
  expect(raw.quizStars[id][10]).toBe(2);
  expect(raw.quizStars['bpmf-05'][0]).toBe(2);
  expect(raw.quizMistakes.filter(m=>m.quizIndex===10).map(m=>({char:m.chose,index:m.itemIndex}))).toEqual(firstWrong.map(({char,index})=>({char,index})));
  const parent=await context.newPage();
  await parent.goto(new URL('#/parent', baseURL).href);
  const section=parent.locator(`[data-testid=parent-lesson][data-lesson="${id}"]`);
  await expect(section).toBeVisible();
  const rows=section.getByTestId('parent-mistake');
  await expect.soft(rows).toHaveCount(3, {timeout:3000});
  await expect.soft(section).toContainText('圖卡複習 1：2 顆星', {timeout:3000});
  const pictures=section.getByTestId('parent-picture-mistake');
  await expect(pictures).toHaveCount(2, {timeout:2500});
  const symbolWrong = firstWrong.find(m=>m.kind==='看圖找符號')!;
  const pictureWrong = firstWrong.find(m=>m.kind==='聽音選圖')!;
  const symbolRow = pictures.filter({hasText:'看圖找符號'});
  const pictureRow = pictures.filter({hasText:'聽音選圖'});
  await expect(symbolRow).toContainText(`選了「${symbolWrong.label}」`);
  await expect(symbolRow).toContainText('答案是「ㄜ」');
  await expect(pictureRow).toContainText(`選了「${pictureWrong.label}」`);
  await expect(pictureRow).toContainText('答案是「白鵝」');
  const other=parent.locator('[data-testid=parent-lesson][data-lesson=bpmf-05]');
  await expect(other).not.toContainText('圖卡複習 1：2 顆星');
  await expect(other.getByTestId('parent-picture-mistake')).toHaveCount(0);

  await expect(section.getByTestId('parent-mistake').first()).toContainText('他選了「ㄒ」');
  if(process.env.QA_SHOTS)await section.screenshot({path:`${process.env.QA_SHOTS}/bpmf-parent-picture-verified-${test.info().project.name}.jpg`,type:'jpeg',quality:77,animations:'disabled'});
});
