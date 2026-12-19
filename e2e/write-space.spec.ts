import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';
import { writeCharacter } from './write-character';

const lesson = JSON.parse(readFileSync('public/content/k1-01.json','utf8')) as Lesson;
const example = lesson.chars.find(x => x.char === '拍')!;

async function openWriting(page: Page) {
  await page.goto(`./#/lesson/k1-01/char/${encodeURIComponent(example.char)}/stroke`);
  await page.getByTestId('btn-rewrite').click();
  const writer = page.getByTestId('writer-box');
  await expect(writer).toHaveAttribute('data-phase','quiz');
  return writer;
}

async function makeMistake(page: Page) {
  const surf = (await page.locator('.writer-host svg').boundingBox())!;
  const x = surf.x + surf.width * .84;
  await page.mouse.move(x, surf.y + surf.height * .10);
  await page.mouse.down();
  await page.mouse.move(x, surf.y + surf.height * .88, {steps:12});
  await page.mouse.up();
}

for (const viewport of [
  { width:1024,height:768,min:420 },
  { width:390,height:844,min:300 },
  { width:412,height:730,min:270 },
  { width:360,height:640,min:244 },
]) {
  test(`${viewport.width}×${viewport.height} 移除大字範例、擴大書寫且不擋操作`, async ({page}, info) => {
    const {width,height,min}=viewport;
    await page.setViewportSize({width,height});
    const writer=await openWriting(page);
    const bounds=(await writer.boundingBox())!;
    console.log(`WRITE-SIZE ${info.project.name} ${width}x${height} ${bounds.width.toFixed(2)}x${bounds.height.toFixed(2)}`);
    if (process.env.WRITE_SPACE_SHOTS && (width===1024 ? info.project.name==='ipad' : info.project.name==='mobile')) {
      await page.screenshot({path:`${process.env.WRITE_SPACE_SHOTS}/${width}x${height}.jpg`,quality:76});
    }
    expect.soft(Math.floor(bounds.width)).toBeGreaterThanOrEqual(min);
    expect.soft(Math.abs(bounds.width-bounds.height)).toBeLessThan(1);
    await expect.soft(page.locator('.stroke-example .ruby, .stroke-example .ruby-char')).toHaveCount(0,{timeout:300});
    const meta=page.getByTestId('stroke-meta-inline');
    await expect.soft(meta).toContainText(example.zhuyin,{timeout:300});
    await expect.soft(meta).toContainText('部首',{timeout:300});
    await expect.soft(meta).toContainText(`${example.strokeCount} 畫`,{timeout:300});
    if(await meta.count()) {
      expect(await meta.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
      expect(await meta.evaluate(el=>parseFloat(getComputedStyle(el).paddingLeft))).toBeGreaterThanOrEqual(6);
    }
    const svg = await page.locator('.writer-host svg').evaluate(e=>{
      const s=e as SVGSVGElement;
      return [s.width.baseVal.value,s.height.baseVal.value];
    });
    const drawable = (await page.locator('.writer-host').boundingBox())!;
    expect(Math.abs(svg[0]-drawable.width)).toBeLessThanOrEqual(2);
    expect(Math.abs(svg[1]-drawable.height)).toBeLessThanOrEqual(2);
    const buttons=['btn-flow-back','btn-next','btn-replay','btn-rewrite','btn-say'];
    for(const id of buttons){
      const btn=page.getByTestId(id);
      await expect(btn).toBeInViewport({ratio:1});
      const r=(await btn.boundingBox())!;
      expect(Math.min(r.width,r.height)).toBeGreaterThanOrEqual(56);
      expect(Math.min((bounds.x+bounds.width),r.x+r.width)-Math.max(bounds.x,r.x)<=0 ||
        Math.min(bounds.y+bounds.height,r.y+r.height)-Math.max(bounds.y,r.y)<=0).toBe(true);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  });
}

test('錯一筆即閃三次、紅框同步、重錯重新開始，提示中還能正確寫完', async ({page},info) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await openWriting(page);
  await makeMistake(page);
  const hint=page.getByTestId('stroke-mistake-hint');
  await expect(hint).toBeVisible({timeout:1500});
  const rev=await hint.getAttribute('data-revision');
  const proof=await hint.evaluate(el=>{
    const pulse=el.getAnimations()[0];
    const duration=Number(pulse.effect!.getComputedTiming().duration);
    const samples=[100,850,1100,1850,2100,2850].map(ms=>{
      pulse.currentTime=ms;
      return Number(getComputedStyle(el).opacity);
    });
    pulse.currentTime=100;
    return {duration,samples,hit:getComputedStyle(el).pointerEvents,color:getComputedStyle(el.querySelector('path')!).fill,frame:getComputedStyle(el.querySelector('.stroke-hint-frame')!).borderTopColor};
  });
  expect(proof.duration).toBeGreaterThanOrEqual(2500);
  expect(proof.duration).toBeLessThanOrEqual(3500);
  expect(proof.samples).toEqual([1,0,1,0,1,0]);
  expect(proof.color).toBe('rgb(255, 183, 3)');
  expect(proof.frame).not.toBe('rgba(0, 0, 0, 0)');
  expect(proof.hit).toBe('none');
  await makeMistake(page);
  await expect(hint).not.toHaveAttribute('data-revision',rev!);
  await expect(hint).toHaveCount(1);
  if(process.env.WRITE_SPACE_SHOTS && info.project.name==='mobile'){
    await page.screenshot({path:`${process.env.WRITE_SPACE_SHOTS}/mistake-lit.jpg`,quality:76});
  }
  await writeCharacter(page,example);
  await expect(hint).toHaveCount(0);
});

test('減少動態時黃筆持續亮兩秒再淡出，不閃',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await openWriting(page);
  await makeMistake(page);
  const hint=page.getByTestId('stroke-mistake-hint');
  await expect(hint).toBeVisible({timeout:1500});
  const proof=await hint.evaluate(el=>{
    const animation=el.getAnimations()[0];
    const duration=Number(animation.effect!.getComputedTiming().duration);
    const samples=[250,800,1450,1950,2100].map(ms=>{
      animation.currentTime=ms;
      return +getComputedStyle(el).opacity;
    });
    animation.currentTime=0;
    return {duration,samples,red:getComputedStyle(el.querySelector('.stroke-hint-frame')!).display};
  });
  expect(proof.duration).toBeGreaterThanOrEqual(2100);
  expect(proof.samples.slice(0,4)).toEqual([1,1,1,1]);
  expect(proof.samples[4]).toBeGreaterThan(0);
  expect(proof.samples[4]).toBeLessThan(1);
  expect(proof.red).toBe('none');
  await expect(hint).toHaveCount(0,{timeout:3500});
});
