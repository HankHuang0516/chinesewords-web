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

test('錯一筆即播紅色方向引導、重錯重新開始，提示中還能正確寫完', async ({page},info) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await openWriting(page);
  await makeMistake(page);
  const hint=page.getByTestId('stroke-mistake-hint');
  await expect(hint).toBeVisible({timeout:1500});
  await expect(hint).toHaveAttribute('data-guide','red-median');
  const rev=await hint.getAttribute('data-revision');
  const proof=await hint.evaluate(el=>{
    const hold=el.getAnimations()[0];
    // 看板 #600：seek 量測前先暫停。動畫跑著 seek 到 82% 邊界時，
    // WebKit getComputedStyle 會取到 seek 後數 ms 的值（opacity <1），
    // Chromium 取 seek 值；暫停後兩邊都量到同一時刻，斷言不放寬。
    hold.pause();
    const duration=Number(hold.effect!.getComputedTiming().duration);
    const opacity=[0.1,0.5,0.82,0.95].map(f=>{
      hold.currentTime=duration*f;
      return Number(getComputedStyle(el).opacity);
    });
    const path=el.querySelector('.stroke-guide-path')!;
    const draw=path.getAnimations()[0];
    draw.pause();
    const drawDuration=Number(draw.effect!.getComputedTiming().duration);
    const offsets=[0.1,0.5,0.9].map(f=>{
      draw.currentTime=drawDuration*f;
      return Number.parseFloat(getComputedStyle(path).strokeDashoffset);
    });
    return {duration,drawDuration,opacity,offsets,hit:getComputedStyle(el).pointerEvents,
      color:getComputedStyle(path).stroke};
  });
  // 引導 650–1800ms 照筆長、播完停留 700ms（stroke-guide.ts 規格）
  expect(proof.drawDuration).toBeGreaterThanOrEqual(650);
  expect(proof.drawDuration).toBeLessThanOrEqual(1800);
  expect(proof.duration).toBe(proof.drawDuration+700);
  expect(proof.opacity.slice(0,3)).toEqual([1,1,1]);
  expect(proof.opacity[3]).toBeGreaterThan(0);
  expect(proof.opacity[3]).toBeLessThan(1);
  expect(proof.offsets[1]).toBeLessThan(proof.offsets[0]);
  expect(proof.offsets[2]).toBeLessThan(proof.offsets[1]);
  expect(proof.color).toBe('rgb(214, 40, 40)');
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

test('減少動態時紅色引導仍描方向、不閃爍，播完消失',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await openWriting(page);
  await makeMistake(page);
  const hint=page.getByTestId('stroke-mistake-hint');
  await expect(hint).toBeVisible({timeout:1500});
  const proof=await hint.evaluate(el=>{
    const hold=el.getAnimations()[0];
    hold.pause(); // 看板 #600：同上，seek 量測前先暫停
    const duration=Number(hold.effect!.getComputedTiming().duration);
    const opacity=[0.1,0.4,0.7,0.82,0.95].map(f=>{
      hold.currentTime=duration*f;
      return Number(getComputedStyle(el).opacity);
    });
    const path=el.querySelector('.stroke-guide-path')!;
    const draw=path.getAnimations()[0];
    draw.pause();
    const drawDuration=Number(draw.effect!.getComputedTiming().duration);
    const offsets=[0.1,0.9].map(f=>{
      draw.currentTime=drawDuration*f;
      return Number.parseFloat(getComputedStyle(path).strokeDashoffset);
    });
    return {duration,drawDuration,opacity,offsets,color:getComputedStyle(path).stroke};
  });
  expect(proof.duration).toBe(proof.drawDuration+700);
  expect(proof.opacity.slice(0,4)).toEqual([1,1,1,1]);
  expect(proof.opacity[4]).toBeGreaterThan(0);
  expect(proof.opacity[4]).toBeLessThan(1);
  expect(proof.offsets[1]).toBeLessThan(proof.offsets[0]);
  expect(proof.color).toBe('rgb(214, 40, 40)');
  await hint.evaluate(el=>{ for(const a of el.getAnimations()) a.play(); });
  await expect(hint).toHaveCount(0,{timeout:3500});
});
