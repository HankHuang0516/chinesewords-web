import { expect, test } from '@playwright/test';

test('取消清除進度：確認畫面與取消都不改紀錄，重載後仍看得到', async ({ page, baseURL }) => {
  const base = new URL(baseURL!);
  const bpmf = base.pathname.includes('/bpmf/');
  const key = bpmf ? 'bpmf-progress' : 'chinesewords-progress';
  const lessonId = bpmf ? 'bpmf-01' : 'k1-01';
  const glyph = bpmf ? 'ㄅ' : '拍';
  const date = '2026-01-01T00:00:00.000Z';
  const fixture = {
    version: 1,
    chars: { [lessonId]: { [glyph]: { learnedAt: date, writeCount: 2, mistakes: 1, lastPracticedAt: date } } },
    quizStars: { [lessonId]: [2] },
    quizMistakes: [],
    storyRead: {},
    totalSeconds: 0,
  };
  const writes: string[] = [];
  const external: string[] = [];
  const errors: string[] = [];
  await page.route('**/*', async (route) => {
    const req = route.request();
    if (new URL(req.url()).origin !== base.origin) {
      external.push(req.method());
      await route.abort();
    } else if (!['GET', 'HEAD'].includes(req.method())) {
      writes.push(req.method());
      await route.abort();
    } else {
      await route.continue();
    }
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(({ storageKey, progress }) => {
    if (!sessionStorage.getItem('idle-test-seeded')) {
      localStorage.setItem(storageKey, JSON.stringify(progress));
      sessionStorage.setItem('idle-test-seeded', '1');
    }
  }, { storageKey: key, progress: fixture });

  const records = () => page.evaluate((storageKey) => {
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (!stored) return null;
    // 正常的前景計時不在清除／取消驗收範圍。
    delete stored.totalSeconds;
    return stored;
  }, key);
  await page.goto('./#/parent');
  const lesson = page.locator(`[data-testid="parent-lesson"][data-lesson="${lessonId}"]`);
  const confirm = page.getByRole('alertdialog');
  const persisted = await records();
  expect(persisted?.quizStars).toEqual(fixture.quizStars);
  expect(persisted?.chars).toEqual(fixture.chars);
  await expect(lesson).toHaveAttribute('data-expanded', 'true');

  await page.getByTestId('btn-clear-progress').click();
  await expect(confirm).toBeVisible();
  expect(await records()).toEqual(persisted);
  await confirm.getByRole('button', { name: '不要', exact: true }).click();
  await expect(confirm).toBeHidden();
  await expect(page).toHaveURL(/#\/parent$/);
  expect(await records()).toEqual(persisted);

  await page.reload();
  await expect(lesson).toHaveAttribute('data-expanded', 'true');
  expect(await records()).toEqual(persisted);
  expect(writes).toEqual([]);
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});
