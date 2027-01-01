import { BACK_BURST_MS } from '../src/navigation/back-burst';
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

// The built release can serve original paths or the exact same bytes from
// the shared media pool. Check the actual source identity, not any hash.
function matchesMediaPath(url: string, path: string): boolean {
  const pathname = new URL(url, 'http://localhost').pathname;
  const hash = createHash('sha256').update(readFileSync('public/' + path)).digest('hex');
  const extension = path.slice(path.lastIndexOf('.'));
  return pathname.endsWith('/' + path) || pathname.endsWith('/media/' + hash + extension);
}
const sloganRecording = 'voice/bpmf/bpmf-0126.mp3';

const memoryCards: { level: string; symbol: string; art: string; slogan: string; shape: string }[] =
  JSON.parse(readFileSync(new URL('../src/data/bpmf-image-memory.json', import.meta.url), 'utf8'));

// 看板 #735：每關符號先進圖像站（記憶卡＋口訣），下一步才筆順；返回鏈 筆順→圖像站→地圖。
test('第1關ㄅ先圖像站再筆順，返回回圖像站', async ({ page }) => {
  await page.goto('./#/lesson/bpmf-01/char/' + encodeURIComponent('ㄅ') + '/image');
  const card = page.getByTestId('image-memory');
  await expect(card).toBeVisible();
  await expect(card.locator('img').first()).toHaveAttribute('data-art-id', 'bpmf-memory/01');
  await expect.poll(async () => matchesMediaPath((await card.locator('img').first().getAttribute('src')) || '', 'art/bpmf-memory/01.webp')).toBe(true);
  await expect(card).toContainText('揮棒打球，ㄅㄅㄅ');
  await expect(page.getByTestId('btn-next')).toBeEnabled();
  await page.getByTestId('btn-next').click();
  await expect(page.getByTestId('writer-box')).toBeVisible();
  await page.getByTestId('btn-flow-back').click();
  await expect(page.getByTestId('image-memory')).toBeVisible();
});

test('第10關ㄦ圖像站圖檔與口訣正確', async ({ page }) => {
  await page.goto('./#/lesson/bpmf-10/char/' + encodeURIComponent('ㄦ') + '/image');
  const card = page.getByTestId('image-memory');
  await expect(card).toBeVisible();
  await expect(card.locator('img').first()).toHaveAttribute('data-art-id', 'bpmf-memory/37');
  await expect.poll(async () => matchesMediaPath((await card.locator('img').first().getAttribute('src')) || '', 'art/bpmf-memory/37.webp')).toBe(true);
  await expect(card).toContainText('耳朵聽聽，ㄦㄦㄦ');
});

// 看板 #735：首頁捲600進圖像站再返回，scrollY精確還原（語音提示延遲插入不得推移）
test('返回首頁 scrollY 精確還原 600', async ({ page }) => {
  await page.goto('./?qa=1');
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.scrollTo(0, 600));
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => scrollY)).toBe(600);
  await page.evaluate(() => {
    const els = [...document.querySelectorAll<HTMLElement>('[data-testid="lesson-card"]')];
    (els.find((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.top < 800; }) || els[0]).click();
  });
  await expect(page).toHaveURL(/#\/lesson\/bpmf-\d+$/);
  const station = page.locator('[data-testid="station"][data-char]:enabled').first();
  await expect(station).toBeVisible();
  const symbol = await station.getAttribute('data-char');
  expect(symbol).toBeTruthy();
  await station.click();
  await expect(page.getByTestId('image-memory')).toBeVisible();
  expect(decodeURIComponent(new URL(page.url()).hash).endsWith('/char/' + symbol + '/image')).toBe(true);
  await page.goBack();
  await expect(page).toHaveURL(/#\/lesson\/bpmf-\d+$/);
  // 刻意再退一次；0.3 秒內的第二下會當成連按，留在地圖。
  await page.waitForTimeout(BACK_BURST_MS + 50);
  await page.goBack();
  await expect(page).toHaveURL(/#\/?$/);
  // 保留延遲語音提示出現後的驗證，避免只檢查初次還原。
  await page.waitForTimeout(1800);
  expect(await page.evaluate(() => scrollY)).toBe(600);
});

// The current BPMF lessons have no word/sentence exercises. A deep link
// must not allow an empty exercise to count as learned.
for (const step of ['word', 'sentence'] as const) {
  test(`空練習 ${step} 不可記成已學，能回地圖`, async ({ page }) => {
    await page.goto('./?qa=1#/lesson/bpmf-01/char/' + encodeURIComponent('ㄅ') + '/' + step);
    const unavailable = page.getByTestId('char-step-unavailable');
    await expect(unavailable).toBeVisible();
    await expect(unavailable).toContainText('這個符號沒有這個練習');
    await expect(page.getByTestId('btn-next')).toHaveCount(0);
    await unavailable.getByRole('button', { name: '回地圖' }).click();
    await expect(page).toHaveURL(/#\/lesson\/bpmf-01$/);
    expect(await page.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('bpmf-progress-qa') || '{}');
      return saved.chars?.['bpmf-01']?.['ㄅ']?.learnedAt;
    })).toBeUndefined();
  });
}

// #735: preserve the fade/interaction check using valid test-only content,
// rather than relying on an empty practice screen that is now forbidden.
test('拼詞站拼讀提示淡出（合法測試詞）', async ({ page }) => {
  const lesson = JSON.parse(readFileSync('public/content/bpmf-01.json', 'utf8'));
  lesson.chars.find((item: { char: string }) => item.char === 'ㄅ').words = [
    { w: '爸爸', ruby: [{ c: '爸', z: 'ㄅㄚˋ' }, { c: '爸', z: 'ㄅㄚ˙' }] },
  ];
  await page.route('**/content/bpmf-01.json', route => route.fulfill({ json: lesson }));
  await page.goto('./?qa=1#/lesson/bpmf-01/char/' + encodeURIComponent('ㄅ') + '/word');
  const hint = page.getByTestId('blend-hint');
  await expect(hint).toBeVisible();
  await expect(hint).toContainText('揮棒打球，ㄅㄅㄅ');
  const opacity = () => hint.evaluate((el) => Number(getComputedStyle(el).opacity));
  expect(await opacity()).toBeGreaterThan(0.9);
  await page.waitForTimeout(4600);
  expect(await opacity()).toBeLessThan(0.05);
  expect(await hint.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');
  await expect(page.getByTestId('btn-next')).toBeDisabled();
  for (let i = 0; i < 2; i++) {
    const tile = page.locator('[data-testid="tile"][data-char="爸"]').first();
    const slot = page.getByTestId('slot').nth(i);
    await tile.scrollIntoViewIfNeeded();
    const from = await tile.boundingBox(), to = await slot.boundingBox();
    if (!from || !to) throw new Error('找不到測試字卡或空格');
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 });
    await page.mouse.up();
    await expect(slot).toHaveAttribute('data-filled', 'true');
  }
  await expect(page.getByTestId('btn-next')).toBeEnabled();
});

// Check each authored card in the built app instead of assuming that an art
// manifest entry guarantees a decodable image or a usable small-screen layout.
const memoryLevels = new Set(memoryCards.map(card => card.level));
expect(memoryCards).toHaveLength(37);
expect(new Set(memoryCards.map(card => card.symbol)).size).toBe(37);
expect(memoryLevels.size).toBe(10);
for (const level of memoryLevels) {
  test(`圖像記憶全卡 ${level}：圖檔、文字、控制項可用`, async ({ page }, info) => {
    if (info.project.name === 'mobile') {
      await page.setViewportSize({ width: 320, height: 568 });
    }
    for (const { symbol, art, slogan, shape } of memoryCards.filter(card => card.level === level)) {
      await test.step(symbol, async () => {
        await page.goto('./#/lesson/' + level + '/char/' + encodeURIComponent(symbol) + '/image');
        const card = page.getByTestId('image-memory');
        await expect(card).toBeVisible();
        const image = card.locator('img').first();
        await expect(image).toHaveAttribute('data-art-id', art);
        await expect.poll(async () => matchesMediaPath((await image.getAttribute('src')) || '', 'art/' + art + '.webp')).toBe(true);
        await expect.poll(() => image.evaluate((img: HTMLImageElement) =>
          img.complete && img.naturalWidth > 0), { timeout: 2500, message: `圖檔可解碼：${art}` }).toBe(true);
        await expect(card.getByText(slogan, { exact: true })).toBeVisible();
        await expect(card.getByText(shape, { exact: true })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(await page.evaluate(() => innerWidth));
        for (const control of [card.getByTestId('btn-memory-say'), page.getByTestId('btn-next')]) {
          await expect(control).toBeEnabled();
          // Trial clicks scroll and verify pointer actionability without playing audio.
          await expect(async () => {
            await control.click({ trial: true, timeout: 750 });
            await expect(control).toBeInViewport({ ratio: 0.99, timeout: 750 });
          }).toPass({ timeout: 5000 });
          const box = await control.boundingBox();
          expect(box?.width).toBeGreaterThanOrEqual(44);
          expect(box?.height).toBeGreaterThanOrEqual(44);
        }
      });
    }
  });
}

for (const mode of ['hk', 'tw', 'recorded'] as const) {
  test(`圖像站口訣播放回報（${mode}）`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.addInitScript(mode => {
      localStorage.setItem('bpmf-settings', JSON.stringify({ version: 1, voice: true }));
      localStorage.setItem('bpmf-voice-note-seen', '1');
      const speech: string[] = [];
      const media: string[] = [];
      const ended: string[] = [];
      Object.assign(window, { sloganSpeech: speech, sloganMedia: media, sloganEnded: ended });
      const observed = new WeakSet<HTMLMediaElement>();
      const voices = [{ lang: 'zh-HK', name: 'Sin-ji' }];
      if (mode === 'tw') voices.push({ lang: 'zh-TW', name: 'Mei-Jia' });
      Object.defineProperty(window, 'SpeechSynthesisUtterance', {
        value: class { volume = 1; lang = ''; constructor(readonly text: string) {} },
      });
      Object.defineProperty(window, 'speechSynthesis', {
        value: Object.assign(new EventTarget(), {
          getVoices: () => voices, cancel() {}, resume() {},
          speak(u: SpeechSynthesisUtterance) {
            if (u.volume > 0) speech.push(u.voice?.lang + ':' + u.text);
          },
        }),
      });
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        if (!observed.has(this)) {
          observed.add(this);
          this.addEventListener('ended', () => {
            if (!this.src.startsWith('data:')) ended.push(this.src);
          });
        }
        if (!this.src.startsWith('data:')) media.push(this.src);
        this.muted = true;
        return play.call(this);
      };
    }, mode);
    await page.route('**/voice/bpmf/index.json', route => route.fulfill({
      json: {
        version: 'test',
        // A missing target is not a malformed index. Production fails closed
        // for empty indexes and traversal-shaped recording paths.
        files: mode === 'recorded' ? { '揮棒打球，ㄅㄅㄅ': 'bpmf/bpmf-0126.mp3' }
          : { '無關詞': 'bpmf/bpmf-0009.mp3' },
      },
    }));
    const events = () => page.evaluate(() => {
      const w = window as unknown as { sloganSpeech: string[]; sloganMedia: string[]; sloganEnded: string[] };
      return { speech: w.sloganSpeech, media: w.sloganMedia, ended: w.sloganEnded };
    });
    const index = page.waitForResponse(r => new URL(r.url()).pathname.endsWith('/voice/bpmf/index.json'));
    await page.goto('./#/lesson/bpmf-01/char/' + encodeURIComponent('ㄅ') + '/image');
    await index;
    if (mode === 'tw') await expect.poll(async () => (await events()).speech.length).toBe(1);
    if (mode === 'recorded') await expect.poll(async () => (await events()).ended.length).toBe(1);
    const status = page.getByTestId('memory-say-status');
    await expect(page.getByText('請安裝台灣國語語音', { exact: false })).toHaveCount(0);
    await page.getByTestId('btn-memory-say').tap();
    if (mode === 'hk') {
      await expect(status).toContainText('請安裝台灣國語語音');
      expect(await events()).toEqual({ speech: [], media: [], ended: [] });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    } else if (mode === 'tw') {
      await expect.poll(async () => (await events()).speech).toEqual([
        'zh-TW:揮棒打球 ㄅㄅㄅ', 'zh-TW:揮棒打球 ㄅㄅㄅ',
      ]);
      await expect(page.getByText('請安裝台灣國語語音', { exact: false })).toHaveCount(0);
    } else {
      await expect.poll(async () => (await events()).ended.length).toBe(2);
      expect((await events()).media).toEqual((await events()).ended);
      expect((await events()).ended.every(url => matchesMediaPath(url, sloganRecording))).toBe(true);
      expect((await events()).speech).toEqual([]);
      await expect(page.getByText('請安裝台灣國語語音', { exact: false })).toHaveCount(0);
    }
    await page.getByTestId('btn-next').tap();
    await expect(page.getByTestId('writer-box')).toBeVisible();
    await page.getByTestId('btn-flow-back').tap();
    await expect(page.getByTestId('image-memory')).toBeVisible();
    await expect(page.getByText('請安裝台灣國語語音', { exact: false })).toHaveCount(0);
  });
}
