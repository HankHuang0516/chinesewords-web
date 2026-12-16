import {chromium} from '/home/hatch/workspace/board56/EClaw/backend/node_modules/playwright/index.mjs';
const BASE='http://127.0.0.1:8792/AiHankApps/chinesewords/';
const OUT=process.env.HOME+'/workspace/board65/shots/';
const chars=['拍','手','左','右','你','他','也','上','下'];
const seed={version:1,chars:{'k1-01':Object.fromEntries(chars.map(c=>[c,{learnedAt:'2026-12-16T00:00:00.000Z'}]))},quizStars:{'k1-01':[3,3]},quizMistakes:[],storyRead:{'k1-01':true},totalSeconds:600};
const browser=await chromium.launch();
for(const [dev,vp] of [['ipad',{width:1024,height:768}],['mobile',{width:390,height:844}]]){
 const ctx=await browser.newContext({viewport:vp,serviceWorkers:'block'});
 await ctx.addInitScript(s=>{localStorage.setItem('chinesewords-progress',JSON.stringify(s));},seed);
 const page=await ctx.newPage();
 const go=async(r,w=2000)=>{await page.goto('about:blank');await page.goto(BASE+r,{waitUntil:'networkidle'}).catch(()=>{});await page.waitForTimeout(w);};
 const log=async(n)=>console.log(dev,n,await page.evaluate(()=>location.hash+' :: '+document.body.innerText.slice(0,140).replace(/\n/g,'|')).catch(()=>'ERR'));
 // result
 await go('#/lesson/k1-01/quiz');
 for(let q=0;q<10;q++){
   const exp=await page.evaluate(()=>document.querySelector('.slot')?.dataset.expected);
   if(exp){const t=page.locator(`.tile[data-char="${exp}"]`).first();const tb=await t.boundingBox(),sb=await page.locator('.slot').first().boundingBox();
     if(tb&&sb){await page.mouse.move(tb.x+tb.width/2,tb.y+tb.height/2);await page.mouse.down();await page.mouse.move(sb.x+sb.width/2,sb.y+sb.height/2,{steps:14});await page.waitForTimeout(250);await page.mouse.up();await page.waitForTimeout(1000);}}
   const btn=page.locator('button',{hasText:/下一題|看星星/});
   if(await btn.count()){await btn.first().click().catch(()=>{});await page.waitForTimeout(1200);}
   const txt=await page.evaluate(()=>document.body.innerText);
   if(!/第 \d 題/.test(txt))break;
 }
 await page.screenshot({path:`${OUT}result-${dev}.png`});await log('result');
 // parent hold: press and hold 900ms, shot while holding
 await go('#/',1600);
 const pb=await page.locator('[data-testid=btn-parent]').boundingBox();
 if(pb){await page.mouse.move(pb.x+pb.width/2,pb.y+pb.height/2);await page.mouse.down();await page.waitForTimeout(900);
   await page.screenshot({path:`${OUT}parent-hold-${dev}.png`});await log('parent-hold');await page.mouse.up();}
 // locked version toast immediate
 await go('#/',1600);
 await page.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.innerText.includes('南一'));b?.click();});
 await page.waitForTimeout(350);await page.screenshot({path:`${OUT}locked-version-${dev}.png`});await log('locked-version');
 await ctx.close();
 // load loading fresh, delay js
 const ctx2=await browser.newContext({viewport:vp,serviceWorkers:'block'});
 const p2=await ctx2.newPage();
 await p2.route('**/assets/*.js',async r=>{await new Promise(s=>setTimeout(s,6000));await r.continue().catch(()=>{});});
 const nav=p2.goto(BASE+'#/',{waitUntil:'commit'}).catch(()=>{});
 await p2.waitForTimeout(1200);await p2.screenshot({path:`${OUT}load-loading-${dev}.png`});
 console.log(dev,'load-loading',await p2.evaluate(()=>document.body.innerText.slice(0,120).replace(/\n/g,'|')).catch(()=>'ERR'));
 await nav.catch(()=>{});await ctx2.close();
 // load error: abort all non-html, wait
 const ctx3=await browser.newContext({viewport:vp,serviceWorkers:'block'});
 const p3=await ctx3.newPage();
 await p3.route('**/*',r=>{const u=r.request().url();if(u.endsWith('/chinesewords/')||u.includes('/assets/'))return r.continue().catch(()=>{});return r.abort().catch(()=>{});});
 await p3.goto(BASE+'#/lesson/k1-02',{waitUntil:'networkidle'}).catch(()=>{});
 await p3.waitForTimeout(5000);await p3.screenshot({path:`${OUT}load-error-${dev}.png`});
 console.log(dev,'load-error',await p3.evaluate(()=>document.body.innerText.slice(0,160).replace(/\n/g,'|')).catch(()=>'ERR'));
 await ctx3.close();
 // offline: load home then offline navigate lesson
 const ctx4=await browser.newContext({viewport:vp,serviceWorkers:'block'});
 const p4=await ctx4.newPage();
 await p4.goto(BASE+'#/',{waitUntil:'networkidle'}).catch(()=>{});await p4.waitForTimeout(1200);
 await ctx4.setOffline(true);
 await p4.evaluate(()=>{location.hash='#/lesson/k1-03';});
 await p4.waitForTimeout(3500);await p4.screenshot({path:`${OUT}load-offline-${dev}.png`}).catch(()=>{});
 console.log(dev,'load-offline',await p4.evaluate(()=>document.body.innerText.slice(0,160).replace(/\n/g,'|')).catch(()=>'ERR'));
 await ctx4.close();
}
await browser.close();
