import { expect, test } from '@playwright/test';
import type { Progress } from '../src/progress/progress';

const id = 'bpmf-06';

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
  const firstWrong:string[]=[];
  for(const [i,g] of group.entries()) for(let kind=0; kind<2; kind++){
    const correct = page.locator(`[data-testid=picquiz-option][data-char="${g}"]`);
    if(i===0){
      const wrong = page.locator(`[data-testid=picquiz-option]:not([data-char="${g}"])`).first();
      firstWrong.push((await wrong.getAttribute('data-char'))!);
      await wrong.click();
      await expect(page.getByTestId('btn-picquiz-next')).toBeDisabled();
    }
    await correct.click();
    await page.getByTestId('btn-picquiz-next').click();
  }
  await expect(page.getByTestId('picquiz-station')).toHaveAttribute('data-state','done');
  const raw = await page.evaluate(()=>JSON.parse(localStorage.getItem('bpmf-progress')!) as Progress);
  console.log(JSON.stringify({scores:raw.quizStars[id],pictureMistakes:raw.quizMistakes.filter(m=>m.quizIndex===10)}));
  expect(raw.quizStars[id][0]).toBe(3);
  expect(raw.quizStars[id][10]).toBe(2);
  expect(raw.quizStars['bpmf-05'][0]).toBe(2);
  expect(raw.quizMistakes.filter(m=>m.quizIndex===10).map(m=>m.chose)).toEqual(firstWrong);
  const parent=await context.newPage();
  await parent.goto(new URL('#/parent', baseURL).href);
  const section=parent.locator(`[data-testid=parent-lesson][data-lesson="${id}"]`);
  await expect(section).toBeVisible();
  const rows=section.getByTestId('parent-mistake');
  await expect.soft(rows).toHaveCount(3, {timeout:3000});
  await expect.soft(section).toContainText('圖卡複習 1：2 顆星', {timeout:3000});
  const pictures=section.getByTestId('parent-picture-mistake');
  await expect(pictures).toHaveCount(2, {timeout:2500});
  await expect(pictures.nth(0)).toContainText('看圖找符號');
  await expect(pictures.nth(0)).toContainText(`選了「${firstWrong[0]}」`);
  await expect(pictures.nth(0)).toContainText('答案是「ㄜ」');
  await expect(pictures.nth(1)).toContainText('聽音選圖');
  await expect(pictures.nth(1)).toContainText('答案是「白鵝」');
  const words: Record<string,string> = { 'ㄟ':'杯子','ㄒ':'西瓜','ㄔ':'火車' };
  await expect(pictures.nth(1)).toContainText(`選了「${words[firstWrong[1]]}」`);
  const other=parent.locator('[data-testid=parent-lesson][data-lesson=bpmf-05]');
  await expect(other).not.toContainText('圖卡複習 1：2 顆星');
  await expect(other.getByTestId('parent-picture-mistake')).toHaveCount(0);

  await expect(section.getByTestId('parent-mistake').first()).toContainText('他選了「ㄒ」');
  if(process.env.QA_SHOTS)await section.screenshot({path:`${process.env.QA_SHOTS}/bpmf-parent-picture-verified-${test.info().project.name}.jpg`,type:'jpeg',quality:77,animations:'disabled'});
});
