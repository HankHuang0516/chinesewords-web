import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';

const bpmf = JSON.parse(readFileSync(new URL('../public/content/index.json', import.meta.url), 'utf8'))
  .versions[0].id === "bpmf";
const el = bpmf ? ['bpmf-01','ㄅ','bpmf-10','ㄦ'] : ['k1-01','拍','k1b-10','地'];
const key = bpmf ? 'bpmf-progress' : 'chinesewords-progress';
const cp = { learnedAt: '2026-01-01T12:00:00.000Z', lastPracticedAt: '2026-01-01T12:00:00.000Z', writeCount: 2, mistakes: 1 };
const backup = { version: 1, chars: { [el[0]]: { [el[1]]: cp }, [el[2]]: { [el[3]]: cp } }, quizStars: { [el[0]]: [3], [el[2]]: [2] }, storyRead: {}, quizMistakes: [], totalSeconds: 95, supporterConfirmed: true };
const upload = (name:string,raw:unknown) => ({name: name+'.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(raw))});

async function stored(p:Page){ return p.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}'),key); }
async function openParent(p:Page) {
  await p.goto('./#/parent');
  await expect(p.getByRole('button',{name:'匯出進度'})).toBeVisible();
}
test('兩課備份真實下載，再匯入新瀏覽器分頁，重新整理仍保留學習紀錄與解鎖', async ({page,browser,baseURL}) => {
  await page.addInitScript(({k,p}) => localStorage.setItem(k,JSON.stringify(p)),{k:key,p:backup});
  await openParent(page);
  const [download] = await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'匯出進度'}).click()]);
  const path=await download.path();
  expect(download.suggestedFilename()).toMatch(/學習進度\.json$/);
  const data=await readFile(path!);
  expect(JSON.parse(data.toString())).toMatchObject({chars:backup.chars,quizStars:backup.quizStars,supporterConfirmed:true});
  const tab=await browser.newContext({baseURL,viewport:page.viewportSize()!});const dst=await tab.newPage();
  try {
    await openParent(dst);
    await dst.locator('input[type=file]').setInputFiles({name:'restored.json',mimeType:'application/json',buffer:data});
    await expect(dst.getByRole('group',{name:'確認匯入'})).toBeVisible();
    expect((await stored(dst)).quizStars ?? {}).toEqual({});
    await dst.getByRole('button',{name:'確認匯入',exact:true}).click();
    await expect(dst.getByText('已匯入學習進度。')).toBeVisible();
    await dst.reload();await expect(dst.getByRole('button',{name:'匯出進度'})).toBeVisible();
    await expect.poll(async()=>await stored(dst)).toMatchObject({chars:backup.chars,quizStars:backup.quizStars,supporterConfirmed:true});
  } finally { await tab.close(); }
});

test('非法星數的備份拒絕匯入，取消有效檔也不改現有跨課紀錄', async ({page}) => {
  await page.addInitScript(({k,p}) => localStorage.setItem(k,JSON.stringify(p)),{k:key,p:backup});
  await openParent(page);
  const input=page.locator('input[type=file]');
  await input.setInputFiles(upload('bad',{...backup,quizStars:{[el[0]]:[9]}}));
  await expect(page.getByText('這不是可讀取的學習進度檔，沒有匯入。')).toBeVisible();
  await expect(page.getByRole('group',{name:'確認匯入'})).toHaveCount(0);
  await input.setInputFiles(upload('cancel',{...backup,quizStars:{},chars:{},supporterConfirmed:false}));
  await page.getByRole('button',{name:'不要匯入'}).click();
  await expect(page.getByRole('group',{name:'確認匯入'})).toHaveCount(0);
  expect(await stored(page)).toMatchObject({chars:backup.chars,quizStars:backup.quizStars,supporterConfirmed:true});
});

for (const oldFile of ['valid','malformed'] as const) {
 test(`先選舊備份（${oldFile}），改選後舊檔晚讀完不影響新備份`, async ({page}) => {
  await page.addInitScript(() => {
    const original=File.prototype.text;
    let release!:()=>void;
    const done=new Promise<void>(resolve => { release=resolve; });
    (window as any).releaseOldBackup=release;
    File.prototype.text=async function(){
      const data=await original.call(this);
      if (this.name==='old.json') { await done; (window as any).oldCompleted=true; }
      return data;
    };
  });
  await openParent(page);
  const input=page.locator('input[type=file]');
  await input.setInputFiles(upload('old', oldFile === 'valid' ? {...backup,quizStars:{[el[0]]:[1]}} : {version:99}));
  await input.setInputFiles(upload('new',backup));
  await expect(page.getByRole('group',{name:'確認匯入'})).toBeVisible();
  await page.evaluate(()=> (window as any).releaseOldBackup());
  await expect.poll(()=>page.evaluate(()=>Boolean((window as any).oldCompleted))).toBe(true);
  await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await expect(page.getByText('這不是可讀取的學習進度檔，沒有匯入。')).toHaveCount(0);
  await page.getByRole('button',{name:'確認匯入',exact:true}).click();
  await expect(page.getByText('已匯入學習進度。')).toBeVisible();
  expect((await stored(page)).quizStars).toEqual(backup.quizStars);
 });
}

test('拒絕損壞、版本不符與過大的備份，仍可確認匯入有效檔', async ({ page }) => {
  await page.addInitScript(({ k, p }) => {
    if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(p));
  }, { k: key, p: backup });
  await openParent(page);

  const input = page.getByLabel('匯入進度');
  const confirmation = page.getByRole('group', { name: '確認匯入' });
  const invalid = '這不是可讀取的學習進度檔，沒有匯入。';
  const scenarios = [
    { name: 'JSON 不完整', buffer: Buffer.from('{'), message: invalid },
    { name: '版本不符', buffer: Buffer.from(JSON.stringify({ ...backup, version: 99 })), message: invalid },
    { name: '檔案超過 10 MiB', buffer: Buffer.alloc(11 * 1024 * 1024), message: '這份進度檔太大，沒有匯入。' },
  ];
  for (const { name, buffer, message } of scenarios) {
    await test.step(name, async () => {
      await input.setInputFiles({ name: 'candidate.json', mimeType: 'application/json', buffer });
      await expect(page.getByText(message, { exact: true })).toBeVisible();
      await expect(confirmation).toHaveCount(0);
      expect(await stored(page)).toMatchObject({
        chars: backup.chars, quizStars: backup.quizStars, supporterConfirmed: true,
      });
    });
  }

  const replacement = { ...backup, quizStars: { [el[0]]: [1] }, supporterConfirmed: false };
  await input.setInputFiles(upload('valid', replacement));
  await expect(confirmation).toBeVisible();
  expect(await stored(page)).toMatchObject({ quizStars: backup.quizStars, supporterConfirmed: true });

  await confirmation.getByRole('button', { name: '確認匯入', exact: true }).tap();
  await expect(page.getByText('已匯入學習進度。', { exact: true })).toBeVisible();
  await expect.poll(() => stored(page)).toMatchObject({
    chars: replacement.chars, quizStars: replacement.quizStars,
  });
  expect((await stored(page)).supporterConfirmed).not.toBe(true);
});

test('備份大小上限包含 10 MiB，超出 1 byte 清除舊確認且不改進度', async ({ page }) => {
  await page.addInitScript(({ k, p }) => localStorage.setItem(k, JSON.stringify(p)), { k: key, p: backup });
  await openParent(page);
  const input = page.getByLabel('匯入進度');
  const confirmation = page.getByRole('group', { name: '確認匯入' });
  const replacement = { ...backup, quizStars: { [el[0]]: [1] } };
  const json = Buffer.from(JSON.stringify(replacement));
  const chooseSize = (bytes: number) => {
    const buffer = Buffer.alloc(bytes, 0x20);
    json.copy(buffer);
    return input.setInputFiles({ name: 'candidate.json', mimeType: 'application/json', buffer });
  };
  const limit = 10 * 1024 * 1024;

  await chooseSize(limit);
  await expect(confirmation).toBeVisible();
  expect((await stored(page)).quizStars).toEqual(backup.quizStars);

  await chooseSize(limit + 1);
  await expect(page.getByText('這份進度檔太大，沒有匯入。', { exact: true })).toBeVisible();
  await expect(confirmation).toHaveCount(0);
  expect((await stored(page)).quizStars).toEqual(backup.quizStars);

  await chooseSize(limit);
  await confirmation.getByRole('button', { name: '確認匯入', exact: true }).click();
  await expect.poll(async () => (await stored(page)).quizStars).toEqual(replacement.quizStars);
});
