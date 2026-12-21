import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { readyLessons, type Lesson, type LessonIndex } from '../src/data/types';
import { passDictation } from './write-character';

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

test('首頁：逐版核對年級鎖定與課卡準備狀態', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('chinesewords-voice-note-seen', '1'));
  await page.goto('./#/');
  const chips = page.getByTestId('version-chip');
  const grades = page.getByTestId('grade-card');
  const cards = page.getByTestId('lesson-card');
  const publishers: Record<string, string> = { k: 'kangxuan', n: 'nani', h: 'hanlin' };
  await expect(chips).toHaveCount(index.versions.length);
  await expect(grades).toHaveCount(index.grades.length);
  for (const grade of index.grades) {
    const button = page.locator(`[data-testid="grade-card"][data-grade="${grade.grade}"]`);
    await expect(button).toHaveAttribute('data-open', String(grade.open));
    if (!grade.open) await expect(button).toHaveAccessibleName(/即將推出/);
  }
  for (const version of index.versions) {
    const chip = page.locator(`[data-testid="version-chip"][data-version="${version.id}"]`);
    await expect(chip).toHaveAttribute('data-open', String(version.open));
    if (!version.open) {
      await expect(chip).toBeDisabled();
      await expect(chip).toHaveAttribute('aria-pressed', 'false');
      continue;
    }
    expect(publishers[version.id], version.id).toBeDefined();
    await expect(chip).toBeEnabled();
    await chip.tap();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    const expected = index.grades
      .filter((grade) => grade.open)
      .flatMap((grade) => grade.terms.flatMap((term) => term.lessons))
      .filter((lesson) => (lesson.publisher ?? 'kangxuan') === publishers[version.id])
      .map((lesson) => ({ id: lesson.id, ready: String(lesson.ready), disabled: !lesson.ready }));
    await expect.poll(() => cards.evaluateAll((list) => list.map((node) => ({
      id: node.getAttribute('data-lesson'),
      ready: node.getAttribute('data-ready'),
      disabled: (node as HTMLButtonElement).disabled,
    }))), version.name).toEqual(expected);
  }
});

test('第 1 課「拍」：筆順→描寫→拼詞→拼句→地圖變黃', async ({ page }, testInfo) => {
  test.skip(!['ipad', 'webkit-ipad'].includes(testInfo.project.name), '只在 iPad（Chromium/WebKit）跑');
  await page.goto('./#/');
  await page.locator('[data-testid="lesson-card"][data-lesson="k1-01"]').click();
  const station = page.locator('[data-testid="station"][data-char="拍"]');
  await expect(station).toHaveAttribute('data-state', 'current');
  await station.click();

  // 筆順播完自動進描寫
  await expect(page.locator('[data-testid="writer-box"]')).toHaveAttribute('data-phase', 'quiz', {
    timeout: 30_000,
  });

  // 沿 medians 用滑鼠描寫
  const box = await page.locator('.writer-host svg').boundingBox();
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

  // 白紙默寫寫對交卷後進拼詞：拍手、拍一拍
  await passDictation(page, pai);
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
  await page.goBack();
  await expect(page).toHaveURL(/#\/$/);
});

const readyChunks = Array.from({ length: Math.ceil(ready.length / 10) }, (_, i) =>
  ready.slice(i * 10, i * 10 + 10),
);
for (const [chunkIndex, chunk] of readyChunks.entries()) {
test(`ready 第 ${chunkIndex + 1} 組（${chunk[0].id} 起 ${chunk.length} 課）地圖打得開、每字筆數 = hanziWriter.strokes 長度`, async (
  { page },
  testInfo,
) => {
  test.skip(!['ipad', 'webkit-ipad'].includes(testInfo.project.name), '只在 iPad（Chromium/WebKit）跑');
  test.setTimeout(600_000);
  for (const entry of chunk) {
    const lesson = JSON.parse(readFileSync(`public/${entry.file}`, 'utf-8')) as Lesson;
    await page.goto(`./#/lesson/${entry.id}`);
    await expect(page.locator('[data-testid="station"]')).toHaveCount(lesson.chars.length, { timeout: 30_000 });
    for (const c of lesson.chars) {
      await page.goto(`./#/lesson/${entry.id}/char/${encodeURIComponent(c.char)}/stroke`);
      const outlinePaths = page.locator(
        '[data-testid="writer-box"] svg > g > g:first-child > path',
      );
      await expect(outlinePaths, `${entry.id} ${c.char}`).toHaveCount(
        c.hanziWriter.strokes.length,
        { timeout: 30_000 },
      );
    }
  }
});
}

test('手機 390×844：字卡拖得動、沒有超出畫面', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', '只在手機跑');
  await page.goto(`./#/lesson/k1-01/char/${encodeURIComponent('拍')}/word`);
  await expect(page.locator('[data-testid="tile"]').first()).toBeVisible();
  await dragTileToSlot(page, '拍', 0);
  await dragTileToSlot(page, '手', 1);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('返回鍵回上一步：拼句→拼詞→筆順→地圖，網址同步', async ({ page }, testInfo) => {
  test.skip(!['ipad', 'webkit-ipad'].includes(testInfo.project.name), '只在 iPad（Chromium/WebKit）跑');
  const charUrl = (step: string) =>
    `/#/lesson/k1-01/char/${encodeURIComponent('拍')}/${step}`;
  await page.goto(charUrl('sentence'));
  await expect(page).toHaveURL(/#\/lesson\/k1-01\/char\/.+\/sentence$/);
  const length = await page.evaluate(() => history.length);
  await page.locator('[data-testid="btn-flow-back"]').click();
  await expect(page).toHaveURL(/#\/lesson\/k1-01\/char\/.+\/word$/);
  await expect(page.locator('[data-testid="tile"]').first()).toBeVisible();
  await page.locator('[data-testid="btn-flow-back"]').click();
  await expect(page).toHaveURL(/#\/lesson\/k1-01\/char\/.+\/stroke$/);
  await expect(page.locator('[data-testid="writer-box"]')).toBeVisible();
  await page.locator('[data-testid="btn-flow-back"]').click();
  await expect(page).toHaveURL(/#\/lesson\/k1-01$/);
  await expect(page.locator('[data-testid="station"]').first()).toBeVisible();
  // 直接進深連結沒有前一個 App 畫面，返回應替換當前項目，不能新增歷史。
  expect(await page.evaluate(() => history.length)).toBe(length);
});

test('載入失敗不死路：自動重試中可回首頁（M3 重試取代錯誤畫面）', async ({ page }, testInfo) => {
  test.skip(
    !['ipad', 'webkit-ipad'].includes(testInfo.project.name),
    '只在 iPad（Chromium/WebKit）跑',
  );
  await page.goto('./#/lesson/k1-07');
  // M3：下載失敗自動重試（1、2、4 秒…），畫面停在載入中、不出現錯誤原文
  await expect(page.getByText('載入中')).toBeVisible();
  await expect(page.getByText(/HTTP 404/)).toHaveCount(0);
  await expect(page.getByText('請稍後再試')).toHaveCount(0);
  // 換網址回首頁不被卡住
  await page.goto('./#/');
  await expect(page.locator('[data-testid="lesson-card"]').first()).toBeVisible();
});
