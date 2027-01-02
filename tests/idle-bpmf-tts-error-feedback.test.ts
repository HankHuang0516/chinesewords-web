import { afterEach, expect, test, vi } from 'vitest';

const wait = () => new Promise<void>(resolve => setTimeout(resolve, 10));
const phrase = '隔離測試沒有錄音的口訣';
class Utterance {
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public text: string) {}
}
async function setup(shared: boolean) {
  vi.resetModules();
  vi.stubEnv('BASE_URL','/AiHankApps/bpmf/b/test-build/');
  vi.stubEnv('VITE_CW_SHARED_MEDIA',shared?'1':'0');
  vi.stubGlobal('location',{hostname:'localhost',origin:'http://localhost'});
  const requests = vi.fn();
  vi.stubGlobal('fetch',requests);
  const spoken: Utterance[]=[];
  const speak=vi.fn((u: Utterance)=>spoken.push(u));
  vi.stubGlobal('window',{speechSynthesis:{getVoices:()=>[{lang:'zh-TW',name:'QA Taiwan'}],speak,cancel:vi.fn()}});
  vi.stubGlobal('SpeechSynthesisUtterance',Utterance);
  if(shared) {
    requests.mockResolvedValueOnce(new Response(JSON.stringify({version:1,entries:{'voice/bpmf/sample.mp3':'/AiHankApps/bpmf/media/'+'a'.repeat(64)+'.mp3'}})));
    await (await import('../src/media/shared-media')).loadSharedMedia();
  }
  requests.mockResolvedValue(new Response(JSON.stringify({version:'fixture',files:{爸爸:'bpmf/sample.mp3'}})));
  const api=await import('../src/speech/say');
  return {...api,spoken,speak};
}
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();vi.unstubAllEnvs();vi.resetModules();});

test.each([true,false])('缺錄音退回台灣國語，瀏覽器發出語音錯誤須回報不可播放 (shared=%s)',async shared=>{
  const ctx=await setup(shared);const unavailable=vi.fn();
  ctx.say(phrase,unavailable);await wait();
  expect(ctx.spoken).toHaveLength(1);
  ctx.spoken[0].onerror?.();await wait();
  console.log('native TTS onerror, unavailable callbacks',unavailable.mock.calls.length);
  expect(unavailable).toHaveBeenCalledTimes(1);
  ctx.spoken[0].onend?.();ctx.spoken[0].onerror?.();
  expect(unavailable).toHaveBeenCalledTimes(1);
});
test('成功朗讀不顯示不可播放訊息，錯誤後手動重播仍可成功',async()=>{
  const ctx=await setup(true);const unavailable=vi.fn();
  ctx.say(phrase,unavailable);await wait();
  ctx.spoken[0].onerror?.();
  expect(unavailable).toHaveBeenCalledTimes(1);
  ctx.say(phrase,unavailable);await wait();
  expect(ctx.spoken).toHaveLength(2);
  ctx.spoken[1].onend?.();ctx.spoken[1].onerror?.();
  expect(unavailable).toHaveBeenCalledTimes(1);
});
test('停止／新一輪後舊朗讀錯誤不得誤報目前口訣不可播放',async()=>{
  const ctx=await setup(true);const old=vi.fn(),next=vi.fn();
  ctx.say(phrase,old);await wait();ctx.stopSaying();
  ctx.say('第二句隔離測試',next);await wait();
  ctx.spoken[0].onerror?.();
  expect(old).not.toHaveBeenCalled();
  expect(next).not.toHaveBeenCalled();
  ctx.spoken[1].onend?.();
  expect(next).not.toHaveBeenCalled();
});
