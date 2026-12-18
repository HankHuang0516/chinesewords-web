import { expect, test } from '@playwright/test';

test('手機《秋千》五字拼句提示不蓋住空格，兩張同字卡都能放入', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    localStorage.setItem('chinesewords-settings', JSON.stringify({version:1,voice:false}));
  });
  await page.goto('./#/lesson/k1-03/char/' + encodeURIComponent('玩') + '/sentence');
  const fill = async (sentence: string) => {
    for (const [index, char] of Array.from(sentence).entries()) {
      await page.locator(`[data-testid="tile"][data-char="${char}"]`).first().click();
      const slot = page.getByTestId('slot').nth(index);
      await slot.click();
      if (index < sentence.length - 1) await expect(slot).toHaveAttribute('data-filled', 'true');
    }
    await expect(page.getByTestId('btn-next')).toBeEnabled();
    await page.getByTestId('btn-next').click();
  };
  await page.getByTestId('btn-scatter').click();
  await fill('我和你玩秋千');
  await page.getByTestId('btn-scatter').click();
  const slots=page.getByTestId('slot');
  await expect(slots).toHaveCount(5);
  const boxes=await page.evaluate(()=>{
    const prompt=document.querySelector('.flow-sentence .build-prompt')!.getBoundingClientRect();
    return Array.from(document.querySelectorAll<HTMLElement>('[data-testid="slot"]'),s=>{
      const b=s.getBoundingClientRect();
      const actual=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
      const overlap=Math.min(prompt.right,b.right)>Math.max(prompt.left,b.left) && Math.min(prompt.bottom,b.bottom)>Math.max(prompt.top,b.top);
      return {index:s.dataset.index,slotHit:s.contains(actual),overlap,top:b.top,bottom:b.bottom,promptTop:prompt.top,promptBottom:prompt.bottom};
    });
  });
  console.log(JSON.stringify(boxes));
  if(process.env.QA_SHOTS)await page.screenshot({path:`${process.env.QA_SHOTS}/five-slots-${info.project.name}.jpg`,type:'jpeg',quality:76});
  expect(boxes.every(b=>b.slotHit&&!b.overlap&&b.top-b.promptBottom>=6),'所有空格中心可點而且不與提示重疊').toBe(true);
  await fill('秋千好好玩');
  await expect(page.getByTestId('station').first()).toBeVisible();
});
