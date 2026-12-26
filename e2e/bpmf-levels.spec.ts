import { imageToStroke } from './bpmf-image-flow';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Lesson } from '../src/data/types';
import { pictureTarget, returnPictureResult } from './bpmf-picture-target';

const levels = ['ㄅㄆㄇ','ㄧㄚㄊㄉ','ㄨㄠㄝㄌ','ㄏㄩㄢㄈ','ㄋㄐㄓㄘ','ㄜㄟㄒㄔ','ㄕㄗㄤㄍ','ㄛㄞㄡㄑ','ㄖㄥㄎㄙ','ㄣㄦ'];
type Point = [number, number];
const finalLesson: { chars: { char: string; hanziWriter: { medians: Point[][] } }[] } =
  JSON.parse(readFileSync(new URL('../public/content/bpmf-10.json', import.meta.url), 'utf8'));

async function mold(page: Page, index: number) {
  const surface = page.locator('.clay-svg');
  const board = page.getByTestId('clay-board');
  const strokes = finalLesson.chars[index].hanziWriter.medians;
  await expect(page.getByTestId('writer-box')).toHaveAttribute('data-phase', 'quiz');
  for (const [stroke, median] of strokes.entries()) {
    await expect(board).toHaveAttribute('data-stroke', String(stroke));
    await expect(board).toHaveAttribute('data-state', 'ready');
    const b = (await surface.boundingBox())!;
    const pts: Point[] = median.map(([x,y]) => [b.x + x * b.width / 1024, b.y + (900 - y) * b.height / 1024]);
    await page.mouse.move(...pts[0]);
    await page.mouse.down();
    for (const [x,y] of pts.slice(1)) await page.mouse.move(x,y,{steps:3});
    await page.mouse.up();
  }
  await expect(page.getByTestId('writer-box')).toHaveAttribute('data-phase', 'done');
  await expect(page.getByTestId('btn-next')).toBeEnabled();
}

test('首頁 10 關、第 10 關最後一個符號能聽、看筆順、捏完', async ({ page }) => {
  // Record the real play() promise so a replay served from browser cache counts.
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      const src = this.currentSrc || this.src;
      const result = play.call(this);
      if (src.endsWith('/audio/bpmf/sym-er.mp3')) {
        void result.then(() => { document.body.dataset.lastBpmfAudio = src; }, () => {});
      }
      return result;
    };
  });
  await page.goto('./');
  const cards = page.getByTestId('lesson-card');
  await expect(cards).toHaveCount(10);
  await expect(cards.locator('.lesson-chars')).toHaveText(levels.map(s=>[...s].join(' ')));
  await cards.last().click();
  await expect(page.getByTestId('station')).toHaveCount(2);
  await expect(page.getByTestId('station').last()).toBeDisabled();
  await page.getByTestId('station').first().click();
  await imageToStroke(page);
  await page.getByTestId('btn-rewrite').click();
  await mold(page,0);
  await page.getByTestId('btn-next').click();
  await expect(page.getByTestId('station').last()).toBeEnabled();
  await page.getByTestId('station').last().click();
  await imageToStroke(page);

  // 等自動示範結束，才另按筆順（Hanzi Writer 播放中不開第二段）。
  await expect(page.getByTestId('writer-box')).toHaveAttribute('data-phase', 'quiz');
  await page.evaluate(() => { delete document.body.dataset.lastBpmfAudio; });
  await page.getByTestId('btn-say').click();
  await expect(page.locator('body')).toHaveAttribute('data-last-bpmf-audio', /\/audio\/bpmf\/sym-er\.mp3$/);
  await page.getByTestId('btn-replay').click();
  await expect(page.getByTestId('writer-box')).toHaveAttribute('data-phase', 'animating');
  await mold(page,1);
  await page.getByTestId('btn-next').click();
  await expect(page.getByTestId('station').last()).toHaveAttribute('data-state', 'learned');
  await expect(page.getByTestId('quiz-station')).toBeEnabled();
});

test('幼稚園教材沒故事書時，返回地圖，不白屏也不影響接下來的測驗',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
    localStorage.setItem('bpmf-progress',JSON.stringify({
      version:1,totalSeconds:0,chars:{'bpmf-01':Object.fromEntries(['ㄅ','ㄆ','ㄇ'].map(c=>[c,{learnedAt:'2026-12-18T00:00:00Z',writeCount:1,mistakes:0}]))},
      quizStars:{},quizMistakes:[],storyRead:{},
    }));
  });
  await page.goto('./#/lesson/bpmf-01/story');
  await expect(page.getByRole('button',{name:'回地圖',exact:true})).toBeVisible({timeout:3000});
  expect(errors).toEqual([]);
  await page.getByRole('button',{name:'回地圖',exact:true}).click();
  await page.getByTestId('quiz-station').click();
  await expect(page.getByTestId('tile').first()).toBeVisible();
});

test('圖卡複習星要計入本關星數，與首頁一致', async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('bpmf-progress',JSON.stringify({
      version:1,totalSeconds:0,chars:{},quizStars:{'bpmf-10':[3,0,0,0,0,0,0,0,0,0,3]},
      storyRead:{},quizMistakes:[],
    }));
  });
  await page.goto('./#/');
  await expect(page.getByTestId('home-quiz-stars')).toContainText('已獲得 6 顆星');
  await page.locator('[data-testid=lesson-card][data-lesson=bpmf-10]').click();
  const total = page.locator('.clay-map-stars');
  await expect(total).toBeVisible();
  await expect(page.getByTestId('picquiz-station')).toHaveAttribute('data-state','done');
  await expect(total).toHaveAttribute('aria-label','本課已得 6 顆星',{timeout:2000});
  await expect(total.locator('img[data-art-id="ui/star"]')).toHaveCount(6); // 6 格全亮，不再寫「× 6」
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});

test('看板 #188 第1關圖卡複習星計入地圖右上總數', async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem('bpmf-progress',JSON.stringify({
      version:1,totalSeconds:0,
      chars:{'bpmf-01':Object.fromEntries(['ㄅ','ㄆ','ㄇ'].map(c=>[c,{learnedAt:'2026-12-18T00:00:00Z',writeCount:1,mistakes:0}]))},
      quizStars:{'bpmf-01':[3,0,0,0,0,0,0,0,0,0,3]},
      storyRead:{},quizMistakes:[],
    }));
  });
  await page.goto('./#/');
  await expect(page.getByTestId('home-quiz-stars')).toContainText('已獲得 6 顆星');
  await page.locator('[data-testid=lesson-card][data-lesson=bpmf-01]').click();
  const total = page.locator('.clay-map-stars');
  await expect(total).toBeVisible();
  await expect(page.getByTestId('quiz-station')).toHaveAttribute('data-state','done');
  await expect(page.getByTestId('picquiz-station')).toHaveAttribute('data-state','done');
  await expect(total).toHaveAttribute('aria-label','本課已得 6 顆星',{timeout:2000});
  await expect(total.locator('img[data-art-id="ui/star"]')).toHaveCount(6); // 6 格全亮，不再寫「× 6」
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
});

const level = 'bpmf-01';
const lesson: Lesson =
  JSON.parse(readFileSync(new URL('../public/content/bpmf-01.json', import.meta.url), 'utf8'));
const chars: string[] = lesson.quizzes[0].afterChars;

test('實際作答得六星，換關後重載仍保留在原關', async ({page,baseURL}) => {
  // Only seed completed strokes. Both sets of stars must be earned in the actual UI.
  const seed = new URL('dot-unit36-fixture',baseURL).href;
  await page.route(seed, r => r.fulfill({contentType:'text/html',body:'<!doctype html><title>QA fixture</title>'}));
  await page.goto(seed);
  await page.evaluate(({level,chars})=>localStorage.setItem('bpmf-progress',JSON.stringify({
    version:1,totalSeconds:0,chars:{[level]:Object.fromEntries(chars.map(c=>[c,{learnedAt:'2026-12-18T00:00:00Z',writeCount:1,mistakes:0}]))},
    quizStars:{},quizMistakes:[],storyRead:{},
  })),{level,chars});
  await page.goto('./#/lesson/'+level);
  await page.getByTestId('quiz-station').first().click();
  for (const row of lesson.quizzes[0].items) {
    await page.locator(`[data-testid=tile][data-char="${row.answer}"]`).click();
    await page.getByTestId('slot').first().click();
    await expect(page.getByTestId('btn-next')).toBeEnabled();
    await page.getByTestId('btn-next').click();
  }
  await expect(page.getByTestId('quiz-stars')).toHaveAttribute('data-stars','3');
  await page.goto('./#/lesson/'+level);
  await page.getByTestId('picquiz-station').first().click();
  const seen = new Set<string>();
  const next = page.getByTestId('btn-picquiz-next');
  for(let n=0; n<lesson.groups[0].length*2; n++){
    const target = await pictureTarget(page,lesson);
    expect(seen.has(target.key)).toBe(false); seen.add(target.key);
    await expect(next).toBeDisabled();
    await page.locator(`[data-testid=picquiz-option][data-char="${target.char}"]`).click();
    await expect(next).toBeEnabled();
    await next.click();
  }
  expect(seen.size).toBe(lesson.groups[0].length*2);
  await returnPictureResult(page,level,3);
  const mapScore=page.locator('.clay-map-stars');
  await expect(page.getByTestId('picquiz-station')).toHaveAttribute('data-state','done');
  await expect(mapScore).toHaveAttribute('aria-label','本課已得 6 顆星');
  await expect(mapScore.locator('img[data-art-id="ui/star"]')).toHaveCount(6);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1);
  await page.goto('./#/');
  await expect(page.getByTestId('home-quiz-stars')).toContainText('已獲得 6 顆星');
  await page.locator('[data-testid=lesson-card][data-lesson=bpmf-02]').click();
  await expect(mapScore).toHaveAttribute('aria-label','本課已得 0 顆星');
  await page.reload();
  await expect(mapScore).toHaveAttribute('aria-label','本課已得 0 顆星');
  await page.goto('./#/');
  await page.locator('[data-testid=lesson-card][data-lesson=bpmf-01]').click();
  await expect(mapScore).toHaveAttribute('aria-label','本課已得 6 顆星');
});
