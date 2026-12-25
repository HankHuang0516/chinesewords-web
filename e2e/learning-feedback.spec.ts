import { unlockQuizzesForTest, unlockStoriesForTest } from './story-progress-fixture';
import { expect, test, type Page } from '@playwright/test';

const base = './#/lesson/k1-01';
const char = `${base}/char/%E6%8B%8D`;

async function mockVoice(page: Page, finishUtterance = false) {
  await page.route("**/voice/**/index.json", route => route.fulfill({ status: 404 }));
  await page.addInitScript((finish) => {
    const root = window as Window & { speechLog?: string[] };
    root.speechLog = [];
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      cancel: () => root.speechLog!.push('stop'),
      // #139：無國語聲音不播；mock 須提供 zh-TW 聲音才驗得到朗讀流程。
      resume: () => {}, getVoices: () => [{ lang: 'zh-TW', name: 'QA Taiwan' }],
      addEventListener: () => {}, removeEventListener: () => {},
      speak: (utterance: SpeechSynthesisUtterance) => {
        root.speechLog!.push(utterance.text);
        if (finish) queueMicrotask(() => utterance.onend?.({} as SpeechSynthesisEvent));
      },
    }});
    // 假 zh-TW 聲音須配假 utterance：原生 setter 只接受真實 voice 物件。
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: class {
      lang = ''; rate = 1; volume = 1; voice: unknown = null;
      onend: (() => void) | null = null; onerror: (() => void) | null = null;
      constructor(public text: string) {}
    }});
  }, finishUtterance);
}
const readSpeech = (page: Page) =>
  page.evaluate(() => (window as Window & {speechLog?: string[]}).speechLog ?? []);

async function place(page: Page, char: string, i = 0) {
  const tile = page.getByTestId('tile').and(page.locator(`[data-char="${char}"]`)).first();
  const slot = page.getByTestId('slot').nth(i);
  // Clicking a selected wrong tile again deselects it. Drag every attempt
  // so the test counts actual drops, not alternating selection toggles.
  await slot.scrollIntoViewIfNeeded();
  await tile.scrollIntoViewIfNeeded();
  const from = (await tile.boundingBox())!;
  const to = (await slot.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
  await page.mouse.up();
}

test('進拼詞朗讀、錯兩次提示、拼完才亮、下一題換聲音', async ({ page }, info) => {
  await mockVoice(page);
  await page.goto(`${char}/word`);
  await expect.poll(() => readSpeech(page)).toContain('拍手');
  await expect(page.getByRole('button', { name:'點我聽' })).toBeVisible();
  const next = page.getByTestId('btn-next');
  await expect(next).toBeDisabled();
  if (process.env.CLAY_FLOW_CAPTURE && info.project.name !== 'webkit-ipad') {
    await next.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${process.env.CLAY_FLOW_CAPTURE}/${info.project.name}-disabled.png` });
  }
  await place(page, '手');
  await expect(page.locator('[data-hint="true"]')).toHaveCount(0);
  await place(page, '手');
  await expect(page.locator('[data-hint="true"]')).toHaveAttribute('data-char', '拍');
  await expect(next).toBeDisabled();
  await place(page, '拍', 0);
  await place(page, '手', 1);
  await expect(next).toBeEnabled();
  if (process.env.CLAY_FLOW_CAPTURE && info.project.name !== 'webkit-ipad') {
    await page.screenshot({ path: `${process.env.CLAY_FLOW_CAPTURE}/${info.project.name}-enabled.png` });
  }
  const last = (await readSpeech(page)).length;
  await next.click();
  await expect(next).toBeDisabled();
  await expect.poll(async () => (await readSpeech(page)).slice(last).slice(-1)[0]).toBe('拍一拍');
});

test('生字、拼句、小測驗進題自動朗讀；返回不受限制', async ({ page }) => {
  await mockVoice(page);
  await unlockQuizzesForTest(page, 'k1-01');
  await page.goto(`${char}/stroke`);
  await expect.poll(async () => (await readSpeech(page)).filter(v => v !== 'stop').join(' ')).toContain('拍');
  await expect(page.getByTestId('btn-next')).toBeDisabled();
  await page.getByTestId('btn-flow-back').click();
  await expect(page.locator('.clay-lesson-map')).toBeVisible();
  await page.goto(`${char}/sentence`);
  await expect.poll(async () => (await readSpeech(page)).filter(v => v !== 'stop').slice(-1)[0]).toContain('拍一拍');
  await expect(page.getByTestId('btn-next')).toBeDisabled();
  const replay = page.getByTestId('btn-prompt-replay');
  await expect(replay).toBeVisible();
  expect((await replay.boundingBox())!.height).toBeGreaterThanOrEqual(56);
  await page.getByTestId('btn-scatter').click();
  const previousEvents = (await readSpeech(page)).length;
  await replay.click();
  await expect.poll(async () => (await readSpeech(page)).slice(previousEvents).slice(-1)[0]).toContain('拍一拍');
  await page.goto(`${base}/quiz/0`);
  await expect.poll(async () => (await readSpeech(page)).filter(v => v !== 'stop').slice(-1)[0]).toBe('拍拍');
  expect((await readSpeech(page)).join(' ')).not.toContain('空格');
  const next = page.getByTestId('btn-next');
  await expect(next).toBeDisabled();
  const right = (await page.getByTestId('slot').getAttribute('data-expected'))!;
  const wrong = (await page.getByTestId('tile').and(page.locator(`:not([data-char="${right}"])`)).first().getAttribute('data-char'))!;
  for (let i = 0; i < 3; i++) await place(page, wrong);
  await expect(page.locator('[data-hint="true"]')).toHaveAttribute('data-char', right);
  await expect(next).toBeDisabled();
  await place(page, right);
  await expect(next).toBeEnabled();
});

test('關掉朗讀後仍可進題，不呼叫語音', async ({ page }) => {
  await mockVoice(page);
  await page.addInitScript(() => localStorage.setItem('chinesewords-settings', JSON.stringify({ voice: false })));
  await page.goto(`${char}/word`);
  await expect(page.getByTestId('btn-next')).toBeDisabled();
  expect((await readSpeech(page)).filter(v => v !== 'stop')).toEqual([]);
});


test('沒有錄音檔時，連續七次拖錯也會輪流鼓勵', async ({ page }) => {
  await mockVoice(page);
  await page.route('**/voice/companions/**', route => route.abort());
  await page.goto(`${char}/word`);
  await expect.poll(() => readSpeech(page)).toContain('拍手');
  const start = (await readSpeech(page)).length;
  for (let attempt = 0; attempt < 7; attempt += 1) {
    await place(page, '手');
    // 看板 #998：放錯念三段（這個是＋字卡＋重試詞），以重試詞計次。
    await expect.poll(async () => (await readSpeech(page)).slice(start)
      .filter(s => ['再試試看', '沒關係，再試一次', '加油，再想一想'].includes(s)).length)
      .toBe(attempt + 1);
  }
  const played = (await readSpeech(page)).slice(start)
    .filter(s => ['再試試看', '沒關係，再試一次', '加油，再想一想'].includes(s));
  expect(new Set(played).size).toBeGreaterThanOrEqual(3);
  expect(played.every((line, index) => index === 0 || line !== played[index - 1])).toBeTruthy();
});

test('故事讀到最後一頁，先念故事再稱讚整課完成', async ({ page }) => {
  await mockVoice(page, true);
  await unlockStoriesForTest(page, 'k1-01');
  await page.route('**/voice/companions/**', route => route.abort());
  await page.goto(`${base}/story`);
  const next = page.getByTestId('btn-next-page');
  await expect(next).toBeVisible();
  for (let i = 0; i < 4; i++) await next.click();
  await expect(page.getByTestId('story-done')).toBeVisible();
  await expect.poll(async () => (await readSpeech(page)).filter(line => line !== 'stop').slice(-1)[0])
    .toContain('這一課完成了 你好棒');
});

test('測驗中間留白不念答案；換畫面會取消待播的後半段', async ({ page }) => {
  await mockVoice(page, true);
  await unlockQuizzesForTest(page, 'k1-01');
  await page.goto(`${base}/quiz/1`);
  await expect.poll(async () => (await readSpeech(page)).filter(line => line !== 'stop')).toContain('你拍手');
  await expect.poll(async () => (await readSpeech(page)).filter(line => line !== 'stop')).toContain('也拍手');
  expect((await readSpeech(page)).join(' ')).not.toMatch(/空格|他也拍手/);
  await page.getByTestId('btn-say').click();
  await page.getByRole('button', { name: '回地圖' }).click();
  await expect(page.locator('.clay-lesson-map')).toBeVisible();
  await expect.poll(async () => (await readSpeech(page)).slice(-1)[0]).toBe('stop');
  await page.waitForTimeout(350);
  expect((await readSpeech(page)).slice(-1)[0]).toBe('stop');
});

test('設定關閉朗讀即停止；關閉時試聽顯示提示；故事返回也停止', async ({ page }) => {
  await mockVoice(page);
  await unlockStoriesForTest(page, 'k1-01');
  await page.goto('./#/settings');
  const preview = page.getByRole('button', { name: '念一次' });
  await preview.click();
  await expect.poll(async () => (await readSpeech(page)).slice(-1)[0]).toContain('拍手的拍');
  await page.getByTestId('setting-voice').click();
  expect((await readSpeech(page)).slice(-1)[0]).toBe('stop');
  await preview.click();
  await expect(page.getByText('語音已關閉，打開「語音」就能試聽。')).toBeVisible();
  expect((await readSpeech(page)).slice(-1)[0]).toBe('stop');
  // #203：提示開啟時點外只關提示不誤觸底下，第一下關提示、第二下才開語音。
  await page.getByTestId('setting-voice').click();
  await expect(page.getByText('語音已關閉，打開「語音」就能試聽。')).toBeHidden();
  await page.getByTestId('setting-voice').click();
  await page.goto(`${base}/story`);
  await page.getByTestId('btn-next-page').click();
  await expect.poll(async () => (await readSpeech(page)).slice(-1)[0]).not.toBe('stop');
  await page.getByRole('button',{ name:'回地圖' }).click();
  await expect(page.locator('.clay-lesson-map')).toBeVisible();
  expect((await readSpeech(page)).slice(-1)[0]).toBe('stop');
});

test('共用語音可依序播出文字、站內錄音、文字', async ({ page }) => {
  await mockVoice(page, true);
  await page.addInitScript(() => {
    const root = window as Window & { speechLog?: string[] };
    Object.defineProperty(window, 'Audio', { configurable: true, value: class {
      src = '';
      onended: (() => void) | null = null;
      pause() {}
      play() {
        root.speechLog?.push(new URL(this.src, location.href).pathname);
        queueMicrotask(() => this.onended?.());
        return Promise.resolve();
      }
    }});
  });
  await page.route('**/content/k1-01.json', async route => {
    const response = await route.fetch();
    const lesson = await response.json();
    lesson.chars[0].say = '前面[[audio/test-phonics.mp3]]後面';
    await route.fulfill({ response, json: lesson });
  });
  await page.goto(`${char}/stroke`);
  await expect.poll(async () => (await readSpeech(page)).filter(line => line !== 'stop')).toEqual([
    '前面', '/AiHankApps/chinesewords/audio/test-phonics.mp3', '後面',
  ]);
});
