import {expect,test} from '@playwright/test';
test('舊備份含已移除課程星星：首頁總數和進課門檻一致', async ({page})=>{
 const quizStars: Record<string, number[]> = {};
 for (const id of ['k1-03','k1-04','k1-05','k1-06','k1b-01','k1b-02']) quizStars[id] = [3,3];
 quizStars['k1b-03'] = [3];
 quizStars['retired-course'] = [3];
 await page.addInitScript(() => localStorage.setItem('chinesewords-voice-note-seen','1'));
 await page.goto('./#/parent');
 await page.locator('input[type=file]').setInputFiles({
   name:'old-progress.json',mimeType:'application/json',
   buffer:Buffer.from(JSON.stringify({version:1,quizStars})),
 });
 await page.getByRole('button',{name:'確認匯入',exact:true}).click();
 await expect(page.getByText('已匯入學習進度。',{exact:true})).toBeVisible();
 expect(await page.evaluate(() => JSON.parse(localStorage.getItem('chinesewords-progress')!).quizStars['retired-course'])).toEqual([3]);
 await page.getByRole('button',{name:'回首頁',exact:true}).click();
 await expect(page.getByTestId('home-quiz-stars')).toContainText('39 顆星');
 const card=page.locator('[data-lesson="k1-00"]');
 await expect(card).toHaveAttribute('data-support-locked','false');
 await card.click();
 await expect(page).toHaveURL(/#\/lesson\/k1-00$/);
 await expect(page.getByTestId('support-panel')).toHaveCount(0);
 await expect(page.locator('.clay-lesson-map')).toBeVisible();
});
