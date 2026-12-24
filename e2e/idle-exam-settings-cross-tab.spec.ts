import { expect, test, type Page } from '@playwright/test';

const key = 'chinesewords-exam-review-settings';
const read = (page: Page) => page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}'), key);

async function parent(page: Page) {
  await page.goto('./#/');
  const entry = page.getByTestId('btn-parent');
  await entry.scrollIntoViewIfNeeded();
  const box = (await entry.boundingBox())!;
  await page.mouse.move(box.x + box.width/2, box.y + box.height/2);
  await page.mouse.down();
  try { await expect(page.getByTestId('exam-settings')).toBeVisible(); }
  finally { await page.mouse.up(); }
  await page.getByTestId('exam-settings').getByRole('button',{name:'康軒版',exact:true}).click();
  await page.getByTestId('exam-settings').getByRole('button',{name:'一年級上',exact:true}).click();
}
async function exam(page: Page) {
  await page.goto('./#/exam-review');
  await expect(page.getByTestId('exam-select')).toBeVisible();
  await page.getByTestId('exam-kind-custom').click();
  await expect(page.getByTestId('exam-custom-picker')).toBeVisible();
}
async function setRange(page: Page) {
  await page.getByRole('button',{name:'期末範圍結束課減一',exact:true}).click();
  const value=(await read(page)).ranges?.['kangxuan|1|上|final'];
  expect(value).toBeDefined();
  expect(value.to).toBeLessThan(12);
  return value;
}
async function setCustom(page: Page) {
  await page.getByTestId('exam-lesson-1').click();
  await expect(page.getByTestId('exam-lesson-1')).toHaveAttribute('aria-pressed','true');
  const settings=await read(page);
  const list=settings.customLessons?.['kangxuan|1|上'];
  expect(list).toEqual([1]);
}

test('normal: sequential changes preserve range and picked lesson after remount',async({page,context})=>{
  await parent(page);
  const range=await setRange(page);
  const b=await context.newPage();
  await exam(b); await setCustom(b);
  expect((await read(b)).ranges?.['kangxuan|1|上|final']).toEqual(range);
  await b.reload(); await b.getByTestId('exam-kind-custom').click();
  await expect(b.getByTestId('exam-lesson-1')).toHaveAttribute('aria-pressed','true');
});

// qa-playbook issue #172: https://github.com/HankHuang0516/qa-playbook/issues/172
test.skip('already-open exam tab must not overwrite later parent exam range',async({page,context})=>{
  await exam(page);
  const p=await context.newPage(); await parent(p);
  const range=await setRange(p);
  await setCustom(page);
  const actual=await read(page);
  console.log('after custom edit',JSON.stringify(actual));
  expect(actual.ranges?.['kangxuan|1|上|final']).toEqual(range);
});

// qa-playbook issue #172: https://github.com/HankHuang0516/qa-playbook/issues/172
test.skip('already-open parent tab must not overwrite later custom lesson selection',async({page,context})=>{
  await parent(page);
  const b=await context.newPage(); await exam(b); await setCustom(b);
  await setRange(page);
  const actual=await read(page);
  console.log('after range edit',JSON.stringify(actual));
  expect(actual.customLessons?.['kangxuan|1|上']).toEqual([1]);
});

// A suspended/background tab may not have handled the storage event yet.
// qa-playbook issue #172: https://github.com/HankHuang0516/qa-playbook/issues/172
test.skip('delayed storage event: different picked lessons in the same group are preserved',async({page,context})=>{
  await page.addInitScript(() => window.addEventListener('storage', e=>e.stopImmediatePropagation(),true));
  await exam(page);
  const b=await context.newPage(); await exam(b); await setCustom(b);
  await page.getByTestId('exam-lesson-2').click();
  await expect(page.getByTestId('exam-lesson-2')).toHaveAttribute('aria-pressed','true');
  expect((await read(page)).customLessons?.['kangxuan|1|上']).toEqual([1,2]);
});

// qa-playbook issue #172: https://github.com/HankHuang0516/qa-playbook/issues/172
test.skip('unreadable latest settings: do not overwrite or pretend a custom choice was saved',async({page,context})=>{
  await exam(page);
  const p=await context.newPage(); await parent(p);
  const previous=await setRange(p);
  await page.evaluate(key => {
    const original=Storage.prototype.getItem;
    Storage.prototype.getItem=function(k:string){ if(k===key) throw new DOMException('QA denied read','SecurityError'); return original.call(this,k); };
    (window as any).restoreExamQARead=()=>{Storage.prototype.getItem=original;};
  },key);
  await page.getByTestId('exam-lesson-1').click();
  await page.evaluate(()=> (window as any).restoreExamQARead());
  const actual=await read(page);
  expect(actual.ranges?.['kangxuan|1|上|final']).toEqual(previous);
  expect(actual.customLessons?.['kangxuan|1|上']??[]).toEqual([]);
  await expect(page.getByTestId('exam-lesson-1')).toHaveAttribute('aria-pressed','false');
  await expect(page.getByText('這次無法儲存考試範圍，原有設定未變更。')).toBeVisible();
});
