import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';
import { writeCharacter } from './write-character';

const character = (JSON.parse(readFileSync('public/content/k1-00.json', 'utf8')) as Lesson).chars.find(c => c.char === '三')!;
async function openWriting(page: Page) {
  await page.goto('./#/lesson/k1-00/char/' + encodeURIComponent(character.char) + '/stroke');
  await page.getByTestId('btn-rewrite').click();
  await expect(page.getByTestId('writer-box')).toHaveAttribute('data-phase', 'quiz');
  const glyph = page.locator('.writer-host svg');
  await expect.poll(async () => glyph.evaluate(el => Math.abs((el as SVGSVGElement).width.baseVal.value-el.parentElement!.clientWidth))).toBeLessThanOrEqual(1);
}
async function drawWithButton(page: Page, button: 'right' | 'middle', reverse=false) {
  const box=(await page.locator('.writer-host svg').boundingBox())!;
  const scale=(box.width-24)/1024;
  for(const stroke of character.hanziWriter.medians){
    const pts=stroke.map(([x,y])=>({x:box.x+12+x*scale,y:box.y+12+(900-y)*scale}));
    if(reverse)pts.reverse();
    await page.mouse.move(pts[0].x,pts[0].y);
    await page.mouse.down({button});
    for(const pt of pts.slice(1))await page.mouse.move(pt.x,pt.y,{steps:3});
    await page.mouse.up({button});
    await page.waitForTimeout(120);
  }
}
const writeCount = (page:Page) => page.evaluate(()=>JSON.parse(localStorage.getItem('chinesewords-progress')??'{}').chars?.['k1-00']?.['三']?.writeCount??0);

for(const button of ['right','middle'] as const){
  test(`${button} 非左鍵不完成筆順或存檔，換正常左鍵可繼續`,async({page})=>{
    await openWriting(page);
    await drawWithButton(page,button);
    await expect(page.getByTestId('writer-box')).toHaveAttribute('data-phase','quiz');
    await expect(page.getByTestId('btn-next')).toBeDisabled();
    expect(await writeCount(page)).toBe(0);
    expect(await page.getByTestId('stroke-mistake-hint').count()).toBe(0);
    await writeCharacter(page,character);
    await expect(page.getByTestId('btn-next')).toBeEnabled();
    expect(await writeCount(page)).toBe(1);
  });
}
test('右鍵反向拖曳不算錯筆，不顯示紅色提示',async({page})=>{
  await openWriting(page);
  // Observe the whole attempted stroke sequence, even if a red hint fades before the last assertion.
  const seen = await page.evaluateHandle(() => {
    let hints = 0;
    const observer = new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof Element && (node.matches('[data-testid="stroke-mistake-hint"]') ||
            node.querySelector('[data-testid="stroke-mistake-hint"]'))) hints++;
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return { count: () => hints, stop: () => observer.disconnect() };
  });
  await drawWithButton(page,'right',true);
  expect(await seen.evaluate(value => value.count())).toBe(0);
  await seen.evaluate(value => value.stop());
  await seen.dispose();
  expect(await page.getByTestId('stroke-mistake-hint').count()).toBe(0);
  await expect(page.getByTestId('btn-next')).toBeDisabled();
  expect(await writeCount(page)).toBe(0);
});
test('正常左鍵寫完仍計一次進度',async({page})=>{
  await openWriting(page);
  await writeCharacter(page,character);
  await expect(page.getByTestId('btn-next')).toBeEnabled();
  expect(await writeCount(page)).toBe(1);
});
