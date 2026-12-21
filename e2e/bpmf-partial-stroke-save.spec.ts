import { imageToStroke, strokeToMap } from './bpmf-image-flow';
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';
const lesson: Lesson = JSON.parse(readFileSync('public/content/bpmf-10.json', 'utf8'));
test('末關完成 ㄣ 後，ㄦ 畫一半返回不誤記，重開再完成各存一次', async ({ page, context }, info) => {
  if (info.project.name.includes('mobile')) await page.setViewportSize({ width: 412, height: 915 });
  await page.goto('./');
  await page.getByTestId('btn-settings').tap();
  await page.getByTestId('setting-voice').tap();
  await page.getByRole('button',{name:'回首頁',exact:true}).tap();
  const course = page.getByTestId('lesson-card').and(page.locator('[data-lesson="bpmf-10"]'));
  await course.tap();
  const stations=page.getByTestId('station'), writer=page.getByTestId('writer-box');
  const board=page.getByTestId('clay-board'), surface=page.locator('.clay-svg');
  const rewrite=page.getByTestId('btn-rewrite'), next=page.getByTestId('btn-next');
  const quiz=page.getByTestId('quiz-station');
  const values=()=>page.evaluate(() => {
    const data=JSON.parse(localStorage.getItem('bpmf-progress') || '{}').chars?.['bpmf-10'] || {};
    return {en:data['ㄣ']?.writeCount??0,er:data['ㄦ']?.writeCount??0};
  });
  // CDP provides real touch move events on Chromium; use actual pointer actions
  // on WebKit, where Playwright has no touch-swipe API.
  const cdp = info.project.use.browserName === 'webkit' ? null : await context.newCDPSession(page);
  const stroke=async (charIndex:number,i:number)=>{
    await expect(board).toHaveAttribute('data-stroke',String(i));
    await expect(board).toHaveAttribute('data-state','ready');
    const b=(await surface.boundingBox())!;
    const pts=lesson.chars[charIndex].hanziWriter.medians[i].map(([x,y])=>({x:b.x+x*b.width/1024,y:b.y+(900-y)*b.height/1024,id:1}));
    if (cdp) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pts[0]] });
      for (const p of pts.slice(1)) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [p] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await page.mouse.move(pts[0].x, pts[0].y);
      await page.mouse.down();
      for (const p of pts.slice(1)) await page.mouse.move(p.x, p.y, { steps: 3 });
      await page.mouse.up();
    }
  };
  const begin=async(i:number)=>{
    await stations.nth(i).tap();
    await imageToStroke(page, 'tap');
    await rewrite.tap();
    await expect(writer).toHaveAttribute('data-phase','quiz');
  };
  await expect(stations.nth(1)).toBeDisabled();
  await expect(quiz).toBeDisabled();
  await begin(0);
  for(let i=0;i<lesson.chars[0].hanziWriter.medians.length;i++)await stroke(0,i);
  await expect(writer).toHaveAttribute('data-phase','done');
  await next.tap();
  await expect(stations.nth(0)).toHaveAttribute('data-state','learned');
  await expect(stations.nth(1)).toBeEnabled();
  await expect(quiz).toBeDisabled();
  expect(await values()).toEqual({en:1,er:0});
  await begin(1);
  expect(lesson.chars[1].hanziWriter.medians.length).toBeGreaterThan(1);
  await stroke(1,0);
  await expect(board).toHaveAttribute('data-stroke','1');
  await expect(next).toBeDisabled();
  expect(await values()).toEqual({en:1,er:0});
  await page.screenshot({path:info.outputPath('half-complete.png'),animations:'disabled'});
  await strokeToMap(page, 'tap');
  await expect(stations.nth(1)).toHaveAttribute('data-state','current');
  await page.reload();
  expect(await values()).toEqual({en:1,er:0});
  await expect(stations.nth(1)).toHaveAttribute('data-state','current');
  await begin(1);
  for(let i=0;i<lesson.chars[1].hanziWriter.medians.length;i++)await stroke(1,i);
  await expect(writer).toHaveAttribute('data-phase','done');
  await next.tap();
  await expect(stations.nth(1)).toHaveAttribute('data-state','learned');
  await expect(quiz).toBeEnabled();
  await page.reload();
  expect(await values()).toEqual({en:1,er:1});
  await expect(quiz).toBeEnabled();
  await page.screenshot({path:info.outputPath('both-saved.png'),animations:'disabled'});
  console.log(JSON.stringify({ input: cdp ? 'Chromium CDP touch' : 'WebKit pointer fallback', viewport: page.viewportSize(), writes: await values() }));
});
