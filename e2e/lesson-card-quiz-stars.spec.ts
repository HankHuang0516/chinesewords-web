import { expect, test } from '@playwright/test';

for (const width of [320,390,1024]) {
  test(`課卡星數照小測驗，完成字數分開顯示（${width}px）`, async ({ page }, info) => {
    await page.setViewportSize({width,height:width===1024?768:844});
    const studied={learnedAt:'2026-12-17T00:00:00Z',lastPracticedAt:'2026-12-17T00:00:00Z',writeCount:1,mistakes:0};
    await page.addInitScript(cp=>{
      const hasScore=new URLSearchParams(location.search).has('score');
      localStorage.setItem('chinesewords-voice-note-seen','1');
      localStorage.setItem('chinesewords-progress',JSON.stringify({
        version:1, chars:{'k1-01':hasScore?{拍:cp,手:cp,左:cp,右:cp}:{拍:cp}},quizStars:hasScore?{'k1-01':[3,2]}:{}
      }));
    },studied);
    for (const earned of [0,5]) {
      await page.goto(earned ? './?score=1#/' : './#/');
      const card=page.locator('[data-testid=lesson-card][data-lesson=k1-01]');
      await expect(card).toBeVisible();
      await expect(page.getByTestId('home-quiz-stars')).toContainText(`${earned} 顆星`);
      const score=card.getByTestId('card-star-count');
      await expect(score).toHaveText(`${earned} 顆星`);
      const icon=score.locator(`img[data-art-id="ui/${earned ? 'star' : 'star-empty'}"]`);
      await expect(icon).toBeVisible();
      await expect.poll(()=>icon.evaluate(e=>(e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
      const learned=card.locator('.lesson-count');
      await expect(learned).toHaveText(earned ? '4/9' : '1/9');
      const bounds=await card.boundingBox(), a=await score.boundingBox(), b=await learned.boundingBox(), p=await card.locator('.lesson-play').boundingBox();
      expect(bounds && a && b && p).toBeTruthy();
      for(const box of [a!,b!,p!]) {
        expect(box.x).toBeGreaterThanOrEqual(bounds!.x-0.5);
        expect(box.x+box.width).toBeLessThanOrEqual(bounds!.x+bounds!.width+0.5);
        expect(box.y+box.height).toBeLessThanOrEqual(bounds!.y+bounds!.height+0.5);
      }
      const overlaps=(x:typeof a,y:typeof a)=>x!.x < y!.x+y!.width-.5 && y!.x<x!.x+x!.width-.5 && x!.y<y!.y+y!.height-.5 && y!.y<x!.y+x!.height-.5;
      expect(overlaps(a,b)||overlaps(a,p)||overlaps(b,p)).toBe(false);
      if(process.env.QA_STAR_SHOTS && width!==320) {
        await card.screenshot({path:`../shots/after-${width}-${earned}-${info.project.name}.jpg`,type:'jpeg',quality:70});
      }
      await card.click();
      await expect(page.getByTestId('map-star-slots')).toHaveAttribute('aria-label',`本課已得 ${earned} 顆星`);
    }
  });
}
