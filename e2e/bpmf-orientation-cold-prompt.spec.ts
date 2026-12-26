import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

type AudioEvent = { event: string; url: string; at: number; current: number; duration: number };
type ProbeWindow = typeof window & { coldPromptAudio: AudioEvent[] };
const wordHash = createHash('sha256').update(readFileSync('public/voice/bpmf/bpmf-0001.mp3.b64')).digest('hex');
const noticeHash = createHash('sha256').update(readFileSync('public/voice/bpmf/bpmf-0203.mp3')).digest('hex');
const notice = (url: string) => url.includes('bpmf-0203.mp3') || url.includes(noticeHash + '.mp3');
const symbol = (url: string) => url.includes('sym-b.mp3');
const word = (url: string) => url.startsWith('blob:');
const wordRequest = (url: URL) => url.pathname.endsWith('/bpmf-0001.mp3.b64') || url.pathname.endsWith('/' + wordHash + '.mp3.b64');

async function enter(page: Page, entry: string, width: number, height: number, delay: number) {
  await page.setViewportSize({ width: height, height: width });
  let requests = 0;
  await page.route(wordRequest, async route => {
    requests++;
    await new Promise(done => setTimeout(done, delay));
    await route.continue();
  });
  await page.addInitScript(() => {
    const saved = {version:1, chars:{'bpmf-01':Object.fromEntries(['ㄅ','ㄆ','ㄇ'].map(c=>[c,
      {learnedAt:'2026-01-01T00:00:00Z',writeCount:1,mistakes:0}]))}, quizStars:{'bpmf-01':[3]},quizMistakes:[],storyRead:{},totalSeconds:0};
    localStorage.setItem('bpmf-progress',JSON.stringify(saved));
    localStorage.setItem('bpmf-progress-qa',JSON.stringify(saved));
    localStorage.setItem('bpmf-voice-note-seen','1');
    localStorage.setItem('bpmf-settings',JSON.stringify({version:1,voice:true}));
    (window as ProbeWindow).coldPromptAudio=[];
    const observed=new WeakSet<HTMLMediaElement>();
    const play=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(){
      this.muted=true;
      if(!observed.has(this)){
        observed.add(this);
        for(const event of ['playing','ended']) this.addEventListener(event,()=> {
          (window as ProbeWindow).coldPromptAudio.push({event,url:this.currentSrc||this.src,at:performance.now(),current:this.currentTime,duration:this.duration});
        }, { capture: true });
      }
      return play.call(this);
    };
  });
  const events=()=>page.evaluate(()=>(window as ProbeWindow).coldPromptAudio);
  await page.goto('./?qa=1#/lesson/bpmf-01/'+entry);
  await page.getByTestId(entry.startsWith('picquiz')?'picquiz-option':'slot').first().waitFor({state:'attached'});
  await expect(page.getByTestId('orientation-notice')).toBeVisible();
  await expect.poll(async()=>(await events()).filter(e=>e.event==='ended'&&notice(e.url)).length,{timeout:15000}).toBe(1);
  expect((await events()).filter(e=>e.event==='playing'&&(symbol(e.url)||word(e.url)))).toHaveLength(0);
  const turn=async()=>{
    const at=await page.evaluate(()=>performance.now());
    await page.setViewportSize({width,height});
    await expect(page.getByTestId('orientation-notice')).toHaveCount(0);
    return at;
  };
  return { events, turn, requests:()=>requests };
}
for(const [width,height] of [[360,640],[390,844]]){
  for(const entry of ['quiz/0','picquiz/0']){
    test(`${width}×${height} 冷載 ${entry} 轉直不漏詞彙且段間不卡住`,async({page})=>{
      const {events,turn,requests}=await enter(page,entry,width,height,2800);
      const at=await turn();
      await expect.poll(async()=>(await events()).filter(e=>e.event==='ended'&&word(e.url)).length,{timeout:12000}).toBe(1);
      const trace=await events(), start=trace.find(e=>e.event==='playing'&&word(e.url))!;
      const end=trace.find(e=>e.event==='ended'&&word(e.url))!;
      expect(end.current).toBeCloseTo(end.duration,2);
      const symbolEnd=trace.find(e=>e.event==='ended'&&symbol(e.url));
      if(entry.startsWith('quiz')){
        expect(symbolEnd).toBeDefined();
        expect(symbolEnd!.duration).toBeGreaterThan(0);
        expect(symbolEnd!.current).toBeCloseTo(symbolEnd!.duration,2);
      }
      const prior=entry.startsWith('quiz')?symbolEnd?.at:at;
      expect(prior).toBeDefined();
      const gap=Math.round(start.at-prior!);
      console.log(`${entry} ${width} cold word gap=${gap}ms requests=${requests()}`);
      expect(gap).toBeLessThan(1500);
      expect(requests()).toBe(1);
      await page.setViewportSize({width:height,height:width});
      await expect.poll(async()=>(await events()).filter(e=>e.event==='ended'&&notice(e.url)).length,{timeout:15000}).toBe(2);
      await turn();
      await page.waitForTimeout(500);
      expect((await events()).filter(e=>e.event==='playing'&&word(e.url))).toHaveLength(1);
    });
  }
}
test('冷載圖卡首次轉直後很快再橫直，尚未播放的詞彙不可被消耗',async({page})=>{
  const {events,turn,requests}=await enter(page,'picquiz/0',360,640,4200);
  await turn();
  await page.waitForTimeout(100);
  expect((await events()).filter(e=>e.event==='playing'&&word(e.url))).toHaveLength(0);
  await page.setViewportSize({width:640,height:360});
  await expect(page.getByTestId('orientation-notice')).toBeVisible();
  await page.waitForTimeout(300);
  await turn();
  await expect.poll(async()=>(await events()).filter(e=>e.event==='ended'&&word(e.url)).length,{timeout:10000}).toBe(1);
  expect((await events()).filter(e=>e.event==='playing'&&word(e.url))).toHaveLength(1);
  expect(requests()).toBe(1);
});
