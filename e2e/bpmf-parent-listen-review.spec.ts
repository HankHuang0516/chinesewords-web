import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import type {Lesson} from '../src/data/types';

const lesson=JSON.parse(readFileSync('public/content/bpmf-06.json','utf8')) as Lesson;

test('正常聽音測驗的兩筆錯題，各自可在家長頁看到當時的代表詞',async({page,context,baseURL},info)=>{
  const setup=new URL('qa-setup-listen',baseURL).href;
  await page.route(setup,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>QA</title>'}));
  await page.goto(setup);
  await page.evaluate(({id,group})=>{
    const progress={learnedAt:'2026-12-18T00:00:00Z',lastPracticedAt:'2026-12-18T00:00:00Z',writeCount:1,mistakes:0};
    localStorage.setItem('bpmf-progress',JSON.stringify({version:1,chars:{[id]:Object.fromEntries(group.map(c=>[c,progress]))}}));
  },{id:lesson.id,group:lesson.groups[0]});
  await page.goto('./#/lesson/'+lesson.id);
  await page.getByTestId('quiz-station').click();
  const wrongs: string[]=[];
  const items=lesson.quizzes[0].items;
  const expectedWords=['白鵝','西瓜'];
  expect(items.slice(0,2).map(item=>item.art)).toEqual(expectedWords);
  for (const [i,question] of items.entries()){
    const slot=page.getByTestId('slot').first();
    if (i<2){
      const wrong=page.locator(`[data-testid=tile]:not([data-char="${question.answer}"])`).first();
      wrongs.push((await wrong.getAttribute('data-char'))!);
      await wrong.click();
      await slot.click();
      await expect(page.getByTestId('hearts')).toHaveAttribute('data-hearts',String(4-i));
    }
    await page.locator(`[data-testid=tile][data-char="${question.answer}"]`).click();
    await slot.click();
    await page.getByTestId('btn-next').click();
  }
  await expect(page.getByTestId('quiz-stars')).toHaveAttribute('data-stars','2');
  const dst=await context.newPage();
  await dst.goto(new URL('#/parent',baseURL).href);
  const section=dst.locator(`[data-testid=parent-lesson][data-lesson="${lesson.id}"]`);
  const rows=section.getByTestId('parent-mistake');
  await expect(rows).toHaveCount(2);
  for(const [i,wrong] of wrongs.entries()){
    await expect(rows.nth(i)).toContainText(`他選了「${wrong}」`);
    await expect(rows.nth(i)).toContainText(`答案是「${items[i].answer}」`);
  }
  console.log('聽音錯題實際列文:',JSON.stringify(await rows.allTextContents()));
  if(process.env.QA_SHOTS)await section.screenshot({path:`${process.env.QA_SHOTS}/listen-review-${process.env.QA_PHASE}-${info.project.name}.jpg`,type:'jpeg',quality:82,animations:'disabled'});
  for (const [i,word] of expectedWords.entries()){
    await expect.soft(rows.nth(i)).toContainText(word,{timeout:2500});
    await expect(rows.nth(i)).not.toContainText('[[audio/');
  }
});
