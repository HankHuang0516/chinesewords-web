import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { readyLessons, type Lesson, type LessonIndex } from '../src/data/types';

const index = JSON.parse(readFileSync('public/content/index.json', 'utf-8')) as LessonIndex;
const ready = readyLessons(index);
const lesson1 = JSON.parse(readFileSync('public/content/k1-01.json', 'utf-8')) as Lesson;
const pai = lesson1.chars.find((c) => c.char === '拍')!;

async function dragTileToSlot(page: Page, char: string, slotIndex: number) {
  const tile = page.locator(`[data-testid="tile"][data-char="${char}"]`).first();
  const slot = page.locator(`[data-testid="slot"][data-index="${slotIndex}"]`);
  const tb = await tile.boundingBox();
  const sb = await slot.boundingBox();
  if (!tb || !sb) throw new Error(`找不到字卡 ${char} 或格子 ${slotIndex}`);
  await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2);
  await page.mouse.down();
  await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height / 2, { steps: 12 });
  await page.mouse.up();
  await expect(slot).toHaveAttribute('data-filled', 'true');
}

async function fillSlots(page: Page, expected: string[]) {
  for (let i = 0; i < expected.length; i++) {
    await dragTileToSlot(page, expected[i], i);
  }
}

test('首頁：版本與年級鎖定、一下準備中', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'ipad', '只在 iPad 跑');
  await page.goto('/#/');
  await expect(page.locator('[data-testid="version-chip"][data-open="true"]')).toHaveCount(1);
  await expect(page.locator('[data-testid="version-chip"][data-open="false"]')).toHaveCount(2);
  await expect(page.locator('[data-testid="grade-card"][data-open="false"]')).toHaveCount(5);
  await expect(page.getByText('即將推出').first()).toBeVisible();
  await expect(page.locator('[data-testid="lesson-card"][data-ready="false"]')).toHaveCount(12);
  await expect(page.locator('[data-testid="lesson-card"][data-ready="true"]')).toHaveCount(
    ready.length,
  );
});

test('第 1 課「拍」：筆順→描寫→拼詞→拼句→地圖變黃', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'ipad', '只在 iPad 跑');
  await page.goto('/#/');
  await page.locator('[data-testid="lesson-card"][data-lesson="k1-01"]').click();
  const station = page.locator('[data-testid="station"][data-char="拍"]');
  await expect(station).toHaveAttribute('data-state', 'current');
  await station.click();

  // 筆順播完自動進描寫
  await expect(page.locator('[data-testid="writer-box"]')).toHaveAttribute('data-phase', 'quiz', {
    timeout: 30_000,
  });

  // 沿 medians 用滑鼠描寫
  const box = await page.locator('[data-testid="writer-box"]').boundingBox();
  if (!box) throw new Error('writer-box 不見了');
  const scale = (box.width - 24) / 1024;
  for (const stroke of pai.hanziWriter.medians) {
    const pts = stroke.map(([x, y]) => ({
      x: box.x + 12 + x * scale,
      y: box.y + 12 + (900 - y) * scale,
    }));
    await page.mouse.move(pts[0].x, pts[0].y);
    await page.mouse.down();
    for (const pt of pts.slice(1)) {
      await page.mouse.move(pt.x, pt.y, { steps: 3 });
    }
    await page.mouse.up();
    await page.waitForTimeout(120);
  }
  await expect(page.locator('[data-testid="writer-box"]')).toHaveAttribute('data-phase', 'done', {
    timeout: 15_000,
  });

  // 拼詞：拍手、拍一拍
  await page.locator('[data-testid="btn-next"]').click();
  await fillSlots(page, ['拍', '手']);
  await page.locator('[data-testid="btn-next"]').click();
  await fillSlots(page, ['拍', '一', '拍']);

  // 拼句：拍一拍
  await page.locator('[data-testid="btn-next"]').click();
  await page.locator('[data-testid="btn-scatter"]').click();
  await fillSlots(page, ['拍', '一', '拍']);
  await expect(page.locator('[data-testid="emoji-pic"]')).toBeVisible();

  // 回地圖，那一站變黃色（learned）
  await page.locator('[data-testid="btn-next"]').click();
  await expect(page.locator('[data-testid="station"][data-char="拍"]')).toHaveAttribute(
    'data-state',
    'learned',
  );
});

test('ready 的每一課地圖打得開、每字筆數 = hanziWriter.strokes 長度', async (
  { page },
  testInfo,
) => {
  test.skip(testInfo.project.name !== 'ipad', '只在 iPad 跑');
  test.setTimeout(600_000);
  for (const entry of ready) {
    const lesson = JSON.parse(readFileSync(`public/${entry.file}`, 'utf-8')) as Lesson;
    await page.goto(`/#/lesson/${entry.id}`);
    await expect(page.locator('[data-testid="station"]')).toHaveCount(lesson.chars.length);
    for (const c of lesson.chars) {
      await page.goto(`/#/lesson/${entry.id}/char/${encodeURIComponent(c.char)}/stroke`);
      const outlinePaths = page.locator(
        '[data-testid="writer-box"] svg > g > g:first-child > path',
      );
      await expect(outlinePaths, `${entry.id} ${c.char}`).toHaveCount(
        c.hanziWriter.strokes.length,
        { timeout: 10_000 },
      );
    }
  }
});

test('手機 390×844：字卡拖得動、沒有超出畫面', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', '只在手機跑');
  await page.goto(`/#/lesson/k1-01/char/${encodeURIComponent('拍')}/word`);
  await expect(page.locator('[data-testid="tile"]').first()).toBeVisible();
  await dragTileToSlot(page, '拍', 0);
  await dragTileToSlot(page, '手', 1);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('返回鍵回上一步：拼句→拼詞→筆順→地圖，網址同步', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'ipad', '只在 iPad 跑');
  const charUrl = (step: string) =>
    `/#/lesson/k1-01/char/${encodeURIComponent('拍')}/${step}`;
  await page.goto(charUrl('sentence'));
  await expect(page).toHaveURL(/#\/lesson\/k1-01\/char\/.+\/sentence$/);
  await page.locator('[data-testid="btn-flow-back"]').click();
  await expect(page).toHaveURL(/#\/lesson\/k1-01\/char\/.+\/word$/);
  await expect(page.locator('[data-testid="tile"]').first()).toBeVisible();
  await page.locator('[data-testid="btn-flow-back"]').click();
  await expect(page).toHaveURL(/#\/lesson\/k1-01\/char\/.+\/stroke$/);
  await expect(page.locator('[data-testid="writer-box"]')).toBeVisible();
  await page.locator('[data-testid="btn-flow-back"]').click();
  await expect(page).toHaveURL(/#\/lesson\/k1-01$/);
  await expect(page.locator('[data-testid="station"]').first()).toBeVisible();
  // 瀏覽器返回也要照網址退
  await page.goBack();
  await expect(page).toHaveURL(/#\/lesson\/k1-01\/char\/.+\/stroke$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/lesson\/k1-01\/char\/.+\/word$/);
});

test('載入失敗不死路：白話提示、回首頁按鈕、換網址清錯誤', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'ipad', '只在 iPad 跑');
  await page.goto('/#/lesson/k1-07');
  await expect(page.getByText('這一課還沒準備好')).toBeVisible();
  await expect(page.getByText(/HTTP 404/)).toHaveCount(0);
  const homeBtn = page.locator('[data-testid="btn-error-home"]');
  const box = await homeBtn.boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(56);
  await homeBtn.click();
  await expect(page.locator('[data-testid="lesson-card"]').first()).toBeVisible();
  // 直接改網址回首頁也要清錯誤
  await page.goto('/#/lesson/k1-07');
  await expect(page.getByText('這一課還沒準備好')).toBeVisible();
  await page.goto('/#/');
  await expect(page.locator('[data-testid="lesson-card"]').first()).toBeVisible();
});
