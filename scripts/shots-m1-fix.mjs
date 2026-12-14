import { chromium } from '@playwright/test';
const BASE='http://localhost:4173';
const browser=await chromium.launch();
for(const [name,vp] of [['ipad',{width:1024,height:768}],['mobile',{width:390,height:844}]]){
 const page=await browser.newPage({viewport:vp,hasTouch:true});
 await page.goto(`${BASE}/#/`);
 await page.waitForSelector('[data-testid="lesson-card"]');
 await page.screenshot({path:`docs/pr-assets/m1-fix/${name}-home.png`});
 const about=await page.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='關於');const r=b?.getBoundingClientRect();return r?{w:r.width,h:r.height}:null});
 const grade=await page.evaluate(()=>{const e=document.querySelector('.grade-open .grade-meta');return e?{text:e.textContent,h:e.getBoundingClientRect().height}:null});
 console.log(name,'about',about,'gradeMeta',grade);
 await page.goto(`${BASE}/#/lesson/k1-01`);
 await page.waitForSelector('[data-testid="station"]');
 await page.screenshot({path:`docs/pr-assets/m1-fix/${name}-map.png`});
 await page.goto(`${BASE}/#/lesson/k1-01/char/${encodeURIComponent('拍')}/word`);
 await page.waitForSelector('[data-testid="tile"]');
 // drag 拍 to slot0
 const tile=page.locator('[data-testid="tile"][data-char="拍"]').first();
 const slot=page.locator('[data-testid="slot"][data-index="0"]');
 const before=await page.evaluate(()=>[...document.querySelectorAll('[data-testid="tile"]')].map(e=>{const r=e.getBoundingClientRect();return[e.dataset.char,Math.round(r.x),Math.round(r.y)]}));
 const tb=await tile.boundingBox(), sb=await slot.boundingBox();
 await page.mouse.move(tb.x+tb.width/2,tb.y+tb.height/2); await page.mouse.down();
 await page.mouse.move(sb.x+sb.width/2,sb.y+sb.height/2,{steps:12}); await page.mouse.up();
 await page.waitForTimeout(400);
 const after=await page.evaluate(()=>[...document.querySelectorAll('[data-testid="tile"]')].map(e=>{const r=e.getBoundingClientRect();return[e.dataset.char,Math.round(r.x),Math.round(r.y)]}));
 const sel=await page.evaluate(()=>window.getSelection()?.toString()??'');
 console.log(name,'tiles before',JSON.stringify(before),'after',JSON.stringify(after),'selection=',JSON.stringify(sel));
 await page.screenshot({path:`docs/pr-assets/m1-fix/${name}-word-placed.png`});
 await page.close();
}
await browser.close();
