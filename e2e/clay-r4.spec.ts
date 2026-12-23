import { expect, test } from '@playwright/test';
import { unlockQuizzesForTest } from './story-progress-fixture';

test('拼詞優先顯示核對過的教材圖，沒有對應圖則用同一課封面', async ({ page }) => {
  await page.goto('./#/lesson/k1-00/char/%E4%B8%80/word');
  let artwork = page.locator('img.practice-lesson-art');
  // 看板 #848：詞「一個」已進詞→圖對照表（hanlin-g1-a-l03/14g1zmr），對照表優先於封面；
  // 查不到對照才用封面的路徑由 tests/board848-word-pictures.test.ts 覆蓋。
  await expect(artwork).toHaveAttribute('data-art-id', 'hanlin-g1-a-l03/14g1zmr');
  await expect.poll(() => artwork.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  await page.goto('./#/lesson/k1-01/char/%E6%8B%8D/word');
  artwork = page.locator('img.practice-lesson-art');
  await expect(artwork).toHaveAttribute('data-art-id', /^k1-01\/[a-z0-9]{7}$/);
  await expect.poll(() => artwork.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
});

test('測驗放大舞台後，窄手機和 iPad 仍能看見四張字卡、聽音和下一題', async ({ page }, info) => {
  const sizes = info.project.name === 'mobile' ? [[360,640], [412,730], [390,844]] : [[1024,768]];
  await unlockQuizzesForTest(page, 'k1-01');
  for (const [width,height] of sizes) {
    await page.setViewportSize({width,height});
    await page.goto('./#/lesson/k1-01/quiz/0');
    await expect(page.getByTestId('btn-say')).toBeInViewport({ratio: 1});
    await expect(page.getByTestId('btn-next')).toBeInViewport({ratio: 1});
    const tiles = await page.getByTestId('tile').evaluateAll(els => els.map(el => {
      const {x,y,width,height} = el.getBoundingClientRect();
      return { width,height,onScreen:x >= 0 && y >= 0 && x+width <= innerWidth+1 && y+height <= innerHeight+1 };
    }));
    expect(tiles).toHaveLength(4);
    expect(tiles.every(t => t.width >= 72 && t.height >= 72 && t.onScreen)).toBe(true);
  }
});

test('音量設定保留，進生字頁自動念與點我聽都用同一個音量', async ({ page }) => {
  await page.route('**/voice/**/index.json', route => route.fulfill({
    json: { version: 'test', warm: [], files: { '拍，拍手的拍': 'k1-01/k1-l01-char-01.mp3' } },
  }));
  await page.addInitScript(() => {
    // Stub the media sink, not the app's lookup/gesture/setting logic.
    // Some headless WebKit images have no MP3 decoder.
    const sources = new WeakMap<HTMLMediaElement, string>();
    Object.defineProperty(HTMLMediaElement.prototype, 'src', {
      configurable: true,
      get(this: HTMLMediaElement) { return sources.get(this) ?? ''; },
      set(this: HTMLMediaElement, url: string) { sources.set(this, url); },
    });
    HTMLMediaElement.prototype.play = function () {
      if (this.src.includes('/k1-l01-char-01.mp3')) {
        const prev = Number(document.documentElement.dataset.voicePlays || 0);
        document.documentElement.dataset.voicePlays = String(prev + 1);
        document.documentElement.dataset.voiceVolume = String(this.volume);
      }
      return Promise.resolve();
    };
  });
  await page.goto('./#/settings');
  await page.getByTestId('setting-volume-quiet').click();
  await expect(page.getByTestId('setting-volume-quiet')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.getByTestId('setting-volume-quiet')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('./#/lesson/k1-01/char/%E6%8B%8D/stroke');
  await expect(page.locator('html')).toHaveAttribute('data-voice-plays', '1');
  await expect(page.locator('html')).toHaveAttribute('data-voice-volume', '0.35');
  await page.getByTestId('btn-say').click();
  await expect(page.locator('html')).toHaveAttribute('data-voice-plays', '2');
  await expect(page.locator('html')).toHaveAttribute('data-voice-volume', '0.35');
});

// Target images show the next arrow before completion (看板 #68), so the
// button stays visible but disabled/dimmed until the stage is finished.
test('沒有完成寫字或拼句時，下一步可見但不可操作', async ({ page }) => {
  const start = './#/lesson/k1-01/char/%E6%8B%8D/';
  await page.goto(start + 'stroke');
  await expect(page.getByTestId('writer-box')).toBeVisible();
  await expect(page.getByTestId('btn-next')).toBeVisible();
  await expect(page.getByTestId('btn-next')).toBeDisabled();
  await page.goto(start + 'sentence');
  await expect(page.getByTestId('btn-scatter')).toBeVisible();
  await expect(page.getByTestId('btn-next')).toBeVisible();
  await expect(page.getByTestId('btn-next')).toBeDisabled();
  await page.getByTestId('btn-scatter').click();
  await expect(page.getByTestId('slot').first()).toBeVisible();
  await expect(page.getByTestId('btn-next')).toBeVisible();
  await expect(page.getByTestId('btn-next')).toBeDisabled();
});

test('手機拼詞有可見指示，新課地圖不先扣心，家長插畫各有留位', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./#/lesson/k1-01');
  await expect(page.locator('.r3-map-hearts')).toBeHidden();
  await page.goto('./#/lesson/k1-01/char/%E6%8B%8D/word');
  await expect(page.getByRole('heading', { name: /拼詞/ })).toBeVisible();
  await expect(page.getByText('把字卡拖進空格', { exact: true })).toBeVisible();
  await page.goto('./#/parent');
  const board = await page.locator('.parent-progress-board').boundingBox();
  for (const icon of ['dad', 'mom']) {
    const picture = page.locator(`img.r1-parent-${icon}`);
    await expect(picture).toBeVisible();
    const rect = await picture.boundingBox();
    expect(rect!.y).toBeGreaterThanOrEqual(board!.y + board!.height);
    expect(rect!.x).toBeGreaterThanOrEqual(0);
    expect(rect!.x + rect!.width).toBeLessThanOrEqual(390);
  }
});
