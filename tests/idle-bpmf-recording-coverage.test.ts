import { afterEach, expect, test, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

// Each lesson's actual prompt must play its Ministry symbol first and then
// the corresponding indexed example recording, not device TTS. Use real
// source/index bytes but a deterministic player; browser decoding is separately
// exercised by e2e/bpmf-recording-playback.spec.ts and the manual QA sweep.
type Char = { char: string; say: string };
type Lesson = { id: string; chars: Char[] };
const readJSON = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const lessons: Lesson[] = readdirSync('public/content').filter(f => /^bpmf-\d+\.json$/.test(f))
  .sort().map(f => readJSON('public/content/' + f));
const source = new Map<string,string>(readJSON('public/audio/bpmf/SOURCE.json').symbols
  .map((s: {symbol:string;file:string}) => [s.symbol,s.file]));
const words: {symbol:string;word:string;slogan:string}[] = readJSON('src/data/bpmf-image-memory.json');
const index: {version:string;files:Record<string,string>} = readJSON('public/voice/bpmf/index.json');
const digest = (b: Buffer) => createHash('sha256').update(b).digest('hex');
const base = '/AiHankApps/bpmf/b/test-build/';
const entries: Record<string,string> = {};
const contents = new Map<string,string>();
const decoded = new Map<string,string>();
for (const path of Object.values(index.files)) {
  const file = 'voice/' + path;
  const content = readFileSync('public/' + file);
  const url = '/AiHankApps/bpmf/media/' + digest(content) + (path.endsWith('.b64') ? '.mp3.b64' : '.mp3');
  entries[file] = url;
  if (path.endsWith('.b64')) {
    contents.set(url, content.toString());
    contents.set(base + file + '?v=' + index.version, content.toString());
    decoded.set(path, 'blob:fixture/' + digest(Buffer.from(content.toString().trim(), 'base64')));
  }
}
const turn = () => new Promise<void>(r => setImmediate(r));
async function settle() { for (let i=0;i<5;i++) await turn(); }

async function setup(shared: boolean) {
  vi.resetModules();
  vi.stubEnv('BASE_URL',base);
  vi.stubEnv('VITE_CW_SHARED_MEDIA',shared?'1':'0');
  vi.stubGlobal('location',{hostname:'localhost',origin:'http://localhost'});
  vi.stubGlobal('window',{speechSynthesis:{getVoices:()=>[{lang:'zh-TW',name:'QA Taiwan'}],speak:vi.fn(),cancel:vi.fn(),resume:vi.fn()}});
  vi.stubGlobal('SpeechSynthesisUtterance',class { constructor(public text:string){} });
  const request = vi.fn(async (url: string) => {
    if (url === base + 'media-map.json') return new Response(JSON.stringify({version:1,entries}));
    if (url === base + 'voice/bpmf/index.json') return new Response(JSON.stringify(index));
    const content = contents.get(url);
    return content === undefined ? new Response('missing',{status:404}) : new Response(content);
  });
  vi.stubGlobal('fetch',request);
  // Associate generated URLs with the exact decoded recording bytes.
  const blobChecks: Promise<void>[] = [];
  const blobHashByUrl = new Map<string,string>();
  let nextBlob = 0;
  vi.spyOn(URL,'createObjectURL').mockImplementation(blob => {
    if (!(blob instanceof Blob)) throw new Error('Expected a decoded audio Blob');
    const url='blob:actual/'+nextBlob++;
    blobChecks.push(blob.arrayBuffer().then(b=>{blobHashByUrl.set(url,'blob:fixture/'+digest(Buffer.from(b)));}));
    return url;
  });
  vi.spyOn(URL,'revokeObjectURL').mockImplementation(()=>{});
  const plays: string[] = [];
  let player: FakeAudio|undefined;
  class FakeAudio {
    src=''; onended:(()=>void)|null=null; onerror:(()=>void)|null=null; currentTime=0;
    constructor(){player=this;}
    play(){plays.push(this.src);return Promise.resolve();}
    pause(){}
  }
  vi.stubGlobal('Audio',FakeAudio);
  if(shared) await (await import('../src/media/shared-media')).loadSharedMedia();
  const {say,stopSaying,unlockSpeech}=await import('../src/speech/say');
  const expectedWord=(word:string)=> {
    const path=index.files[word];
    expect(path,word).toBeTruthy();
    return decoded.get(path) ?? (shared?entries['voice/'+path]:base+'voice/'+path+'?v='+index.version);
  };
  const normalized=async ()=>{await Promise.all(blobChecks);return plays.map(p=>blobHashByUrl.get(p)??p);};
  return {say,stopSaying,unlockSpeech,player:()=>player!,plays,normalized,expectedWord,speak:window.speechSynthesis.speak};
}
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();vi.unstubAllEnvs();vi.resetModules();});

test.each([false,true])('十課37個注音的真實例詞錄音順序、來源與內容接線 (shared=%s)',async shared=>{
  const ctx=await setup(shared);
  const seen=new Set<string>();
  for(const lesson of lessons) for(const char of lesson.chars){
    const word=words.find(w=>w.symbol===char.char)!.word;
    const clip=source.get(char.char)!;
    expect(char.say,lesson.id+' '+char.char).toBe('[['+clip+']]'+word);
    expect(seen.has(char.char)).toBe(false);seen.add(char.char);
    ctx.plays.length=0;
    ctx.say(char.say);await settle();
    expect(await ctx.normalized(),char.char+' before end').toEqual([base+clip]);
    ctx.player().onended!();await settle();
    expect(await ctx.normalized(),char.char+' after end').toEqual([base+clip,ctx.expectedWord(word)]);
    ctx.player().onended!();await settle();
    expect(await ctx.normalized()).toEqual([base+clip,ctx.expectedWord(word)]);
  }
  expect(seen.size).toBe(37);expect(ctx.speak).not.toHaveBeenCalled();
});

test.each([false,true])('切換題目後舊符號的結束事件不再播放上一題例詞 (shared=%s)',async shared=>{
  const ctx=await setup(shared);
  const [a,b]=lessons[0].chars;
  ctx.say(a.say);await settle();
  const stale=ctx.player().onended!;
  ctx.say(b.say);await settle();
  const current=ctx.player().onended!;
  stale();await settle();
  expect(await ctx.normalized()).toEqual([base+source.get(a.char),base+source.get(b.char)]);
  current();await settle();
  expect(await ctx.normalized()).toEqual([base+source.get(a.char),base+source.get(b.char),ctx.expectedWord(words.find(w=>w.symbol===b.char)!.word)]);
  ctx.stopSaying();expect(ctx.speak).not.toHaveBeenCalled();
});

test.each([false,true])('37句圖像口訣均播放對應的索引錄音 (shared=%s)',async shared=>{
  const ctx=await setup(shared);
  expect(words).toHaveLength(37);
  for(const {symbol,slogan} of words){
    ctx.plays.length=0;
    ctx.say(slogan);await settle();
    expect(await ctx.normalized(),symbol).toEqual([ctx.expectedWord(slogan)]);
    ctx.player().onended!();await settle();
    expect(await ctx.normalized()).toEqual([ctx.expectedWord(slogan)]);
  }
  expect(ctx.speak).not.toHaveBeenCalled();
});

// qa-playbook #373: first trusted pointer/key interaction can arrive while
// the automatically started teacher recording owns the reusable player.
test.each([false,true])('第一次觸碰不能以靜音暖機覆寫正在播的口訣 (shared=%s)',async shared=>{
  const ctx=await setup(shared);
  const slogan=words[0].slogan;
  ctx.say(slogan);await settle();
  const expected=ctx.expectedWord(slogan);
  const handler=ctx.player().onended;
  const before=ctx.player().src;
  expect(handler).not.toBeNull();
  ctx.unlockSpeech();await settle();
  expect(ctx.player().src).toBe(before);
  expect(ctx.player().onended).toBe(handler);
  expect(await ctx.normalized()).toEqual([expected]);
  ctx.player().onended!();await settle();
  // The deferred first warmup is still available once playback is idle.
  ctx.unlockSpeech();await settle();
  expect(ctx.plays).toHaveLength(2);
  expect(ctx.plays[1]).toMatch(/^data:audio\/wav/);
  ctx.say(slogan);await settle();
  expect((await ctx.normalized()).slice(-1)[0]).toBe(expected);
});

test.each([false,true])('沒有活躍錄音時仍可暖機，再點聽播放正確口訣 (shared=%s)',async shared=>{
  const ctx=await setup(shared);
  ctx.unlockSpeech();await settle();
  expect(ctx.plays).toHaveLength(1);
  expect(ctx.plays[0]).toMatch(/^data:audio\/wav/);
  ctx.unlockSpeech();await settle();
  expect(ctx.plays).toHaveLength(1);
  ctx.say(words[0].slogan);await settle();
  expect((await ctx.normalized())[1]).toBe(ctx.expectedWord(words[0].slogan));
});
