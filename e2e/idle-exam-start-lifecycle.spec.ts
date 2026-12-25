import { expect, test, type Page } from '@playwright/test';
import { createSession } from '../src/exam-review/review';

async function openDelayedExam(page: Page, doubleClickSync = false) {
  await page.addInitScript(() => {
    localStorage.setItem('chinesewords-voice-note-seen', '1');
    localStorage.setItem('chinesewords-settings', JSON.stringify({version:1,voice:false}));
    const push=history.pushState.bind(history);
    const writes: {kind:string;hash:string}[]=[];
    Object.assign(window,{qaExamHistory:writes});
    history.pushState=(state: any,title:string,url?: string | URL | null) => {
      if(state?.examReview==='writing') writes.push({kind:'writing',hash:location.hash});
      return push(state,title,url);
    };
  });
  let release!:()=>void;
  let requested!:()=>void;
  const gate=new Promise<void>(resolve=>{release=resolve;});
  const sawRequest=new Promise<void>(resolve=>{requested=resolve;});
  await page.route('**/content/k1-01.json',async route=>{requested();await gate;await route.continue();});
  await page.goto('./?qa=1#/');
  await page.getByTestId('exam-review-banner').click();
  await expect(page.getByTestId('exam-select')).toBeVisible();
  await page.getByRole('button',{name:'康軒版',exact:true}).click();
  await page.getByRole('button',{name:'一年級上',exact:true}).click();
  await page.getByTestId('exam-kind-custom').click();
  await page.getByTestId('exam-custom-clear').click();
  await page.getByTestId('exam-lesson-1').click();
  const start=page.getByTestId('exam-start');
  if(doubleClickSync) await start.evaluate((button:HTMLButtonElement)=>{button.click();button.click();});
  else await start.click();
  await sawRequest;
  return release;
}

// 總複習進度跟學習進度存在一起；還沒搬過的舊存檔才在自己的 key
async function savedExam(page:Page) {
  return page.evaluate(()=>{
    const progress=JSON.parse(localStorage.getItem('chinesewords-progress-qa')??'null');
    return progress?.examSession??JSON.parse(localStorage.getItem('chinesewords-exam-review-session-qa')??'null');
  });
}

async function writingPushes(page:Page) {
  return page.evaluate(()=>((window as any).qaExamHistory as {kind:string;hash:string}[]));
}

test('總複習等待教材時連點開始，寫字歷史只新增一筆', async ({page}) => {
  const release=await openDelayedExam(page,true);
  // Button may be disabled in the fixed app; if still available use a real second click.
  const start=page.getByTestId('exam-start');
  if(await start.isEnabled()) await start.click();
  // The selected scope and both entry buttons are locked until the current
  // operation settles; the back button remains available.
  const locked=await start.isDisabled();
  console.log('start locked during load',locked);
  if(locked) {
    await expect(page.getByTestId('exam-lesson-1')).toBeDisabled();
    await expect(page.getByRole('button',{name:'二年級上',exact:true})).toBeDisabled();
    await expect(page.getByRole('button',{name:'南一版',exact:true})).toBeDisabled();
    await expect(page.getByTestId('exam-custom-clear')).toBeDisabled();
    await expect(page.getByTestId('exam-kind-final')).toBeDisabled();
    await expect(page.getByTestId('exam-loading')).toBeVisible();
    await expect(page.getByTestId('btn-exam-back')).toBeEnabled();
  }
  release();
  await expect(page.getByTestId('dictation-board')).toBeVisible();
  await page.waitForTimeout(100);
  const writes=await writingPushes(page);
  console.log('writing pushes',JSON.stringify(writes));
  expect(writes).toEqual([{kind:'writing',hash:'#/exam-review'}]);
  expect(locked).toBe(true);
  await page.getByTestId('btn-dictation-back').click();
  await expect(page.getByTestId('exam-select')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('exam-review-banner')).toBeVisible();
});

for(const exitVia of ['畫面返回','瀏覽器返回'] as const) {
test(`總複習等待教材時${exitVia}回首頁，舊請求完成不得新增首頁寫字歷史`,async({page})=>{
  const release=await openDelayedExam(page);
  if(exitVia==='畫面返回') await page.getByTestId('btn-exam-back').click();
  else await page.goBack();
  await expect(page.getByTestId('exam-review-banner')).toBeVisible();
  const response=page.waitForResponse(r=>r.url().endsWith('/content/k1-01.json'));
  release();
  await response;
  await page.waitForTimeout(150);
  const writes=await writingPushes(page);
  console.log('after leaving',JSON.stringify(writes));
  expect(writes).toEqual([]);
  await expect(page.getByTestId('exam-review-banner')).toBeVisible();
});
}

test('總複習教材404，保留選範圍、不進無法作答的載入畫面',async({page},info)=>{
  const prior=createSession('kangxuan',1,'上','custom',{from:2,to:2},[{char:'人',lessonId:'k1-02',lesson:2}],42,[2]);
  await page.addInitScript(session=>{
    localStorage.setItem('chinesewords-exam-review-session-qa', JSON.stringify(session));
    localStorage.setItem('chinesewords-voice-note-seen','1');
    const writes: string[]=[]; Object.assign(window,{qaMissingWrites:writes});
    const push=history.pushState.bind(history);
    history.pushState=(state:any,title:string,url?:string|URL|null)=>{
      if(state?.examReview==='writing')writes.push(location.hash);
      return push(state,title,url);
    };
  },prior);
  await page.route('**/content/k1-01.json',route=>route.fulfill({status:404,body:'not found'}));
  await page.goto('./?qa=1#/');
  await page.getByTestId('exam-review-banner').click();
  await page.getByRole('button',{name:'康軒版',exact:true}).click();
  await page.getByRole('button',{name:'一年級上',exact:true}).click();
  await page.getByTestId('exam-kind-custom').click();
  await page.getByTestId('exam-custom-clear').click();
  await page.getByTestId('exam-lesson-1').click();
  const response=page.waitForResponse(r=>r.url().endsWith('/content/k1-01.json')&&r.status()===404);
  await page.getByTestId('exam-start').click();
  await response;
  await page.waitForTimeout(300);
  if(process.env.QA_SHOTS) await page.screenshot({path:`${process.env.QA_SHOTS}/missing-initial-${info.project.name||'390'}.png`});
  console.log('missing lesson history',await page.evaluate(()=>(window as any).qaMissingWrites),'select',await page.getByTestId('exam-select').count(),'body',await page.locator('main').innerText().catch(()=>''));
  expect(await page.evaluate(()=>(window as any).qaMissingWrites)).toEqual([]);
  await expect(page.getByTestId('exam-select')).toBeVisible();
  await expect(page.getByTestId('exam-load-error')).toBeVisible();
  const saved=await savedExam(page);
  console.log('retained previous exam',saved.seed,saved.lessons);
  expect(saved).toEqual(prior);
  if(process.env.QA_SHOTS) {
    await page.getByTestId('exam-load-error').scrollIntoViewIfNeeded();
    await page.screenshot({path:`${process.env.QA_SHOTS}/missing-${info.project.name||'390'}.png`});
  }
  await expect(page.getByTestId('exam-lesson-1')).toHaveAttribute('aria-pressed','true');
  // The missing response is not cached forever. A successful subsequent
  // load may enter writing and replace the old session only now.
  await page.unroute('**/content/k1-01.json');
  await page.getByTestId('exam-start').click();
  await expect(page.getByTestId('dictation-board')).toBeVisible();
  const recovered=await savedExam(page);
  expect(recovered.lessons).toEqual([1]);
  console.log('recovered exam',recovered.lessons);
  await page.getByTestId('btn-dictation-back').click();
  await expect(page.getByTestId('exam-select')).toBeVisible();
  await page.getByTestId('btn-exam-back').click();
  await expect(page.getByTestId('exam-review-banner')).toBeVisible();
});
