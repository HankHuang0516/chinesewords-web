import { unlockStoriesForTest } from './story-progress-fixture';
import { expect, test } from '@playwright/test';
const start='./#/lesson/k1-01';

test('黏土拼詞、拼句保留原字卡和進入練習的控制', async ({page}) => {
  await page.goto(`${start}/char/%E6%8B%8D/word`);
  const word=page.locator('.clay-word');
  await expect(word.locator('img.practice-lesson-art[data-art-id^="k1-01/"]:not([data-art-id$="/cover"])')).toBeVisible();
  await expect(word.getByTestId('slot')).toHaveCount(2);
  for(const tile of await word.getByTestId('tile').all()){
    const box=(await tile.boundingBox())!;
    expect(Math.min(box.width,box.height)).toBeGreaterThanOrEqual(72);
  }
  await page.goto(`${start}/char/%E6%8B%8D/sentence`);
  const sentence=page.locator('.clay-sentence');
  await sentence.getByTestId('btn-scatter').click();
  await expect(sentence.getByTestId('slot').first()).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
});

test('故事書第 1 頁載入核准插圖，可朗讀、翻頁及回地圖', async ({page}) => {
  await unlockStoriesForTest(page, 'k1-01');
  await page.goto(`${start}/story`);
  const story=page.locator('.clay-story');
  await expect(story.getByTestId('story-page')).toHaveAttribute('data-page','0');
  await expect.poll(()=>story.locator('.story-pic img').evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await story.getByRole('button',{name:'朗讀本頁'}).click();
  await story.getByTestId('btn-next-page').click();
  await expect(story.getByTestId('story-page')).toHaveAttribute('data-page','1');
  await story.getByTestId('btn-prev-page').click();
  await expect(story.locator('.story-pic img')).toBeVisible();
  await story.getByRole('button',{name:'回地圖'}).click();
  await expect(page.locator('.clay-lesson-map')).toBeVisible();
});
