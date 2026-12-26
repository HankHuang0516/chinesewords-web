import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { loadVoiceManifest } from '../scripts/voice-manifest.mjs';
import { quizBankSpeech } from '../src/speech/quiz-bank-speech';

// 看板 #981（Mac 範圍改小 b）：索引裡的句子在課文裡找不到就列出來。
// 課文 sayable 全集＝每課 chars say/words/sentences、story、quizzes、
// quizBank stem、dictation、examples，加「「X」學完了！」與「答對了！」模板。
// 既有孤兒（多為舊例句/詞卡來源）以 baseline 鎖住，只准減少不准新增；
// #981 刪掉的 43 支碎片詞/切壞拼句必須不在清單與索引裡。

const REMOVED_981 = [
  'hanlin-g3-a-l03-quiz-28', 'hanlin-g3-b-l04-quiz-35', 'hanlin-g3-b-l05-quiz-28',
  'hanlin-g3-b-l06-quiz-32', 'hanlin-g3-b-l07-quiz-25', 'hanlin-g3-b-l08-quiz-29',
  'hanlin-g3-b-l09-quiz-27', 'hanlin-g3-b-l11-quiz-30', 'hanlin-g3-b-l11-quiz-31',
  'hanlin-g3-b-l12-quiz-29',
  'nani-g3-a-l01-word-07', 'nani-g3-a-l02-word-04', 'nani-g3-a-l02-word-07',
  'nani-g3-a-l02-word-16', 'nani-g3-a-l03-word-04', 'nani-g3-a-l04-word-13',
  'nani-g3-a-l04-word-22', 'nani-g3-a-l04-word-27', 'nani-g3-a-l05-word-08',
  'nani-g3-a-l06-word-18', 'nani-g3-a-l08-word-03', 'nani-g3-a-l10-word-11',
  'nani-g3-a-l11-word-28', 'nani-g3-a-l12-word-11', 'nani-g3-a-l12-word-20',
  'nani-g3-b-l02-word-17', 'nani-g3-b-l03-word-18', 'nani-g3-b-l03-word-21',
  'nani-g3-b-l04-word-02', 'nani-g3-b-l04-word-04', 'nani-g3-b-l04-word-08',
  'nani-g3-b-l07-word-10', 'nani-g3-b-l07-word-17', 'nani-g3-b-l08-word-09',
  'nani-g3-b-l09-word-04', 'nani-g3-b-l09-word-12', 'nani-g3-b-l09-word-26',
  'nani-g3-b-l10-word-18', 'nani-g3-b-l10-word-19', 'nani-g3-b-l11-word-02',
  'nani-g3-b-l12-word-11', 'nani-g3-b-l12-word-14', 'nani-g3-b-l12-word-24',
];

// #981 刪 43 支後實測 582（sentence 267/word 256/quiz 39/story 13/prompt 7）。
// 12/25 換詞、重錄後 580；挖空題改用 □ 比對後 570。
const ORPHAN_BASELINE = 567;

type Entry = { id: string; text: string; zhuyin: string; kind: string; lesson: string; file: string };

function sayableTexts(): Set<string> {
  const sayable = new Set<string>();
  const add = (text: unknown) => { if (typeof text === 'string' && text) sayable.add(text); };
  // 看板 #998：放錯卡時念的固定句（「這個是」＋字卡＋重試詞），由畫面組出來，課文裡找不到。
  for (const text of ['這個是', '再試試看', '沒關係，再試一次', '加油，再想一想']) add(text);
  const dir = join(process.cwd(), 'public/content');
  for (const fn of readdirSync(dir).filter(f => f.endsWith('.json'))) {
    let data: unknown;
    try { data = JSON.parse(readFileSync(join(dir, fn), 'utf8')); } catch { continue; }
    for (const lesson of (Array.isArray(data) ? data : [data]) as any[]) {
      if (!lesson || typeof lesson !== 'object' || !Array.isArray(lesson.chars)) continue;
      // 看板 #1060：選錯字時照畫面注音念「（ㄉㄥ）」，這個注音要真的在課文裡出現過。
      for (const [, z] of JSON.stringify(lesson).matchAll(/"(?:z|zhuyin)":"([^"]+)"/g)) add(`（${z}）`);
      for (const c of lesson.chars) {
        add(c.say);
        add(`「${c.char}」學完了！`);
        for (const w of c.words ?? []) add(typeof w === 'string' ? w : w.w);
        for (const s of c.sentences ?? []) add(typeof s === 'string' ? s : s.text);
      }
      for (const p of lesson.story?.pages ?? []) add(typeof p === 'string' ? p : p.text);
      for (const q of lesson.quizzes ?? []) {
        for (const item of q.items ?? []) {
          add(item.sentence);
          if (item.sentence) add(`答對了！${item.sentence}`);
          // 挖空題念題目：空格念「叮」，清單上寫成 □（看板 #1029）
          if (Array.isArray(item.ruby) && Number.isInteger(item.blank)) {
            add(item.ruby.map((r: { c: string }, i: number) => (i === item.blank ? '□' : r.c)).join(''));
          }
        }
      }
      for (const item of lesson.quizBank ?? []) add(quizBankSpeech(item)); // 「點我聽」念的那一句，不是原題目
      for (const item of lesson.dictation ?? []) { add(item.line); add(item.text); }
      for (const ex of lesson.examples ?? []) { add(ex.text); add(ex.sentence); }
    }
  }
  return sayable;
}

it('#981 索引孤兒句列出且不新增，43 支舊錄音已移除', () => {
  const { entries } = loadVoiceManifest('.') as { entries: Entry[] };
  const sayable = sayableTexts();
  // 畫面自己念的提示（例如默寫沒寫字的提醒）不在課文裡：程式裡真的有這一句才算有用到
  const screens = readdirSync('src', { recursive: true }).filter(f => /\.tsx?$/.test(String(f)))
    .map(f => readFileSync(join('src', String(f)), 'utf8')).join('\n');
  // 小測驗做完念的「得到幾顆星」是程式把星數（0～3）放進句子裡，不是漏用
  if (screens.includes('`測驗做完了，得到 ${stars} 顆星！`')) for (const n of [0, 1, 2, 3]) sayable.add(`測驗做完了，得到 ${n} 顆星！`);
  // 12/26 改字、還沒重錄的舊句（題庫、字卡、例句）：逐支列在清單裡，新句要真的是現在的題目才算（重錄後把那一列刪掉）
  const waiting = JSON.parse(readFileSync('docs/voice/quizbank-rerecord-1226.json', 'utf8')).items as { file: string; old: string; new: string }[];
  for (const item of waiting) expect(sayable.has(item.new), `重錄清單的新句不是現在的題目：${item.new}`).toBe(true);
  const rerecord = new Set(waiting.map(item => `${item.file}\t${item.old}`));
  // 12/26 不適合小孩、已經從課文拿掉的詞：這張只改字不動錄音檔，舊錄音等下一張錄音的 PR 一起刪，刪完把這份名單拿掉
  const retired = new Set(['壽考', '守寡', '逝世', '乾杯', '閹割', '接吻', '嬌娃', '抄家', '醜臉', '胖子']);
  for (const word of retired) expect(sayable.has(word), `不適合的詞又回到課文：${word}`).toBe(false);
  const orphans = entries.filter(e => !sayable.has(e.text) && !retired.has(e.text) && !rerecord.has(`${e.file.replace(/^(?:public\/)?(?:voice\/)?/, '')}\t${e.text}`) && !(e.kind === 'prompt' && screens.includes(`'${e.text}'`)));
  // 列出來（Mac 要求）：課文找不到的索引句逐支印出，供後續清理。
  console.log(`voice index orphans ${orphans.length}:\n` +
    orphans.map(e => `${e.id}\t${e.kind}\t${e.lesson}\t${e.text}`).join('\n'));
  expect(orphans.length).toBeLessThanOrEqual(ORPHAN_BASELINE);

  const ids = new Set(entries.map(e => e.id));
  for (const id of REMOVED_981) expect(ids.has(id), `${id} 應已從清單移除`).toBe(false);

  // 索引（public/voice/*/index.json）也不得再引用這 43 支音檔。
  const voiceDir = join(process.cwd(), 'public/voice');
  const removedFiles = new Set(REMOVED_981.map(id => `${id}.mp3`));
  for (const scope of readdirSync(voiceDir)) {
    let index: { files: Record<string, string>; warm: string[] };
    try {
      index = JSON.parse(readFileSync(join(voiceDir, scope, 'index.json'), 'utf8'));
    } catch { continue; }
    for (const file of [...Object.values(index.files), ...index.warm]) {
      expect(removedFiles.has(file.split('/').pop() ?? ''), `${scope} 索引仍引用 ${file}`).toBe(false);
    }
  }
});

it('#981 a：了解標音 ㄌㄧㄠˇ ㄐㄧㄝˇ', () => {
  const { entries } = loadVoiceManifest('.') as { entries: Entry[] };
  const entry = entries.find(e => e.id === 'nani-g5-b-l09-sent-05');
  expect(entry?.text).toBe('媽媽瀏覽新聞，了解天氣。');
  expect(entry?.zhuyin).toContain('ㄌㄧㄠˇ ㄐㄧㄝˇ');
  expect(entry?.zhuyin).not.toContain('˙ㄌㄜ ㄐㄧㄝˇ');
});
