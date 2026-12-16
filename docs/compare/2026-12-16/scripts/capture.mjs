import {chromium} from '/home/hatch/workspace/board56/EClaw/backend/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const BASE='http://127.0.0.1:8792/AiHankApps/chinesewords/';
const OUT=process.env.HOME+'/workspace/board65/shots/';
const lessons=['k1-00','k1-01','k1-02','k1-03','k1-04','k1-05','k1-06','k1b-01','k1b-02','k1b-03','k1b-04','k1b-05','k1b-06','k1b-07','k1b-08','k1b-09','k1b-10','k1b-11','k1b-12'];
const chars=['拍','手','左','右','你','他','也','上','下'];
const seed={version:1,chars:{'k1-01':Object.fromEntries(chars.map(c=>[c,{learnedAt:'2026-12-16T00:00:00.000Z'}]))},quizStars:{'k1-01':[3,3]},quizMistakes:[],storyRead:{'k1-01':true},totalSeconds:600};
const browser=await chromium.launch();
for(const [dev,vp] of [['ipad',{width:1024,height:768}],['mobile',{width:390,height:844}]]){
 const ctx=await browser.newContext({viewport:vp,deviceScaleFactor:1});
 await ctx.addInitScript(s=>{localStorage.setItem('chinesewords-progress',JSON.stringify(s));},seed);
 const page=await ctx.newPage();
 const go=async(r,w=2000)=>{await page.goto('about:blank');await page.goto(BASE+r,{waitUntil:'networkidle'}).catch(()=>{});await page.waitForTimeout(w);};
 const shot=async(name)=>{await page.screenshot({path:`${OUT}${name}-${dev}.png`});
   console.log(dev,name,await page.evaluate(()=>location.hash+' :: '+document.body.innerText.slice(0,110).replace(/\n/g,'|')));};
 await go('#/');await shot('home');
 // locked version: click 南一 chip
 await page.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.includes('南一'));b?.click();});
 await page.waitForTimeout(900);await shot('locked-version');
 await go('#/grade/2');await shot('locked-grade');
 for(const l of lessons){await go(`#/lesson/${l}`,1600);await shot('map-'+l);}
 await go('#/lesson/k1-01/char/%E6%8B%8D/stroke',3200);await shot('stroke');
 await go('#/lesson/k1-01/char/%E6%8B%8D/word');await shot('word');
 await go('#/lesson/k1-01/char/%E6%8B%8D/sentence');await shot('sentence');
 // quiz states
 const drag=async(correct)=>{
   const exp=await page.evaluate(()=>document.querySelector('.slot')?.dataset.expected);
   const tiles=await page.locator('.tile').all();
   let target=null;
   for(const t of tiles){const c=await t.getAttribute('data-char');if((c===exp)===correct){target=t;break;}}
   if(!target)return;
   const tb=await target.boundingBox(),sb=await page.locator('.slot').first().boundingBox();
   if(!tb||!sb)return;
   await page.mouse.move(tb.x+tb.width/2,tb.y+tb.height/2);await page.mouse.down();
   await page.mouse.move(sb.x+sb.width/2,sb.y+sb.height/2,{steps:16});await page.waitForTimeout(300);await page.mouse.up();
   await page.waitForTimeout(1100);
 };
 await go('#/lesson/k1-01/quiz');await shot('quiz-answering');
 await drag(false);await shot('quiz-wrong');
 await go('#/lesson/k1-01/quiz');await drag(true);await shot('quiz-correct');
 // result: finish quiz
 await go('#/lesson/k1-01/quiz');
 for(let q=0;q<8;q++){
   const txt=await page.evaluate(()=>document.body.innerText);
   if(/顆星|完成|結算|太棒|答對了幾/.test(txt)&&!/第 \d 題/.test(txt))break;
   if(await page.locator('.slot').count()){await drag(true);}
   const next=page.locator('button',{hasText:'下一題'});
   if(await next.count()){await next.first().click().catch(()=>{});await page.waitForTimeout(1100);}
 }
 await shot('result');
 await go('#/lesson/k1-01/story',2800);await shot('story');
 await go('#/lesson/k1-01/story/complete',2400);await shot('complete');
 // parent hold gate: short click btn-parent
 await go('#/',1600);
 await page.locator('[data-testid=btn-parent]').click().catch(e=>console.log(dev,'parent click err'));
 await page.waitForTimeout(1000);await shot('parent-hold');
 await go('#/parent');await shot('parent-panel');
 await go('#/settings');await shot('settings');
 await go('#/about');await shot('about');
 // load loading: delay assets
 const p2=await ctx.newPage();
 await p2.route('**/assets/**',async r=>{await new Promise(s=>setTimeout(s,5000));await r.continue().catch(()=>{});});
 const nav=p2.goto(BASE+'#/',{waitUntil:'commit'}).catch(()=>{});
 await p2.waitForTimeout(1600);await p2.screenshot({path:`${OUT}load-loading-${dev}.png`});
 console.log(dev,'load-loading',await p2.evaluate(()=>document.body.innerText.slice(0,110).replace(/\n/g,'|')).catch(()=>'ERR'));
 await nav.catch(()=>{});await p2.close();
 // load error: block content json
 const p3=await ctx.newPage();
 await p3.route('**/*.json',r=>r.abort().catch(()=>{}));
 await p3.goto(BASE+'#/lesson/k1-01',{waitUntil:'networkidle'}).catch(()=>{});
 await p3.waitForTimeout(2000);await p3.screenshot({path:`${OUT}load-error-${dev}.png`});
 console.log(dev,'load-error',await p3.evaluate(()=>document.body.innerText.slice(0,140).replace(/\n/g,'|')).catch(()=>'ERR'));
 await p3.close();
 // offline
 const p4=await ctx.newPage();
 await p4.goto(BASE+'#/',{waitUntil:'networkidle'}).catch(()=>{});await p4.waitForTimeout(1200);
 await ctx.setOffline(true);
 await p4.reload({waitUntil:'commit'}).catch(()=>{});
 await p4.waitForTimeout(2000);await p4.screenshot({path:`${OUT}load-offline-${dev}.png`}).catch(()=>{});
 console.log(dev,'load-offline',await p4.evaluate(()=>document.body.innerText.slice(0,140).replace(/\n/g,'|')).catch(()=>'ERR'));
 await ctx.setOffline(false);await p4.close();
 await ctx.close();
}
await browser.close();
console.log('shots',fs.readdirSync(OUT).length);
