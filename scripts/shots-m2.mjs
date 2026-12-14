import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
mkdirSync('docs/pr-assets/m2', { recursive: true });
const now = new Date().toISOString();
const chars = ['拍','手','左','右','你','他','也','上','下'];
const progress = { version:1,
  chars:{'k1-01':Object.fromEntries(chars.map(c=>[c,{learnedAt:now,writeCount:2,mistakes:3,lastPracticedAt:now}]))},
  quizStars:{'k1-01':[2,3]},
  quizMistakes:[{lessonId:'k1-01',quizIndex:0,itemIndex:0,chose:'左',at:now}],
  storyRead:{}, totalSeconds:1500 };
const browser = await chromium.launch();
for (const [name, vp] of [['ipad',{width:1024,height:768}],['mobile',{width:390,height:844}]]) {
  const ctx = await browser.newContext({ viewport: vp, hasTouch:true, isMobile:name==='mobile' });
  const page = await ctx.newPage();
  await page.addInitScript(p=>localStorage.setItem('chinesewords-progress',JSON.stringify(p)), progress);
  const shot = async (route, file, wait=900) => { await page.goto('http://localhost:4173'+route); await page.waitForTimeout(wait); await page.screenshot({path:`docs/pr-assets/m2/${file}-${name}.png`}); console.log(file,name); };
  await shot('/#/lesson/k1-01','map');
  await shot('/#/lesson/k1-01/quiz/0','quiz',2600);
  // 答對一題畫面
  const tile = page.locator('[data-testid="tile"][data-char="手"]').first();
  const slot = page.locator('[data-testid="slot"][data-index="0"]');
  const tb = await tile.boundingBox(), sb = await slot.boundingBox();
  await page.mouse.move(tb.x+tb.width/2,tb.y+tb.height/2); await page.mouse.down();
  await page.mouse.move(sb.x+sb.width/2,sb.y+sb.height/2,{steps:12}); await page.mouse.up();
  await page.waitForTimeout(700);
  await page.screenshot({path:`docs/pr-assets/m2/quiz-correct-${name}.png`}); console.log('quiz-correct',name);
  await shot('/#/lesson/k1-01/story','story');
  await page.locator('[data-testid="btn-next-page"]').click(); await page.waitForTimeout(500);
  await page.screenshot({path:`docs/pr-assets/m2/story-page2-${name}.png`});
  await shot('/#/parent','parent',1200);
  await shot('/#/settings','settings');
  await ctx.close();
}
await browser.close();
