// 題庫挑戰（quizBank）內容檢查：12/26 巡檢讀完 3,498 題，題目壞在「結構對、內容不對」，
// 舊檢查只看四個選項、答案在選項裡，所以全部放行。這支把那幾類寫成規則：
//   1. 注音選擇的選項一定是注音，別的題型一定不是注音
//   2. 題目裡不能看得到答案（例：聽寫題把答案字直接寫在句子裡）
//   3. 選詞填空、拼詞的答案要是整個詞，不能只剩第一個字；空格數要跟答案一樣長
//   4. 給出題的人看的備註（見課文、台詞…）不能留在題目裡；四選一不能叫孩子「寫出」
//   5. 題目寫的讀音要跟這句話對得上：有詞可查就查《國語辭典簡編本》，
//      查不到詞的多音字要列在 quiz-bank-reviewed.json（逐句看過才加）
//   6. 沒有例句可以判斷時，選項不能有兩個字都念那個音
//   7. 逐題讀過、確認「也算對」的選項不能再放回去
//   8. 拼句：選項是整句（不是 A-B-C 代號）、每段從詞的邊界切、題目裡的擺法不能照題號固定
//   9. 選項最長 18 字（畫面在 360 寬量過放得下的長度，見 e2e/quiz-bank-long-choice.spec.ts）
//  10. 「點我聽」念的那一句（quizBankSpeech）：選注音的題目不可以念出被問的那個字，也不可以念出答案的注音；
//      聽寫、聽音選字要照樣念得出讀音；不可以留「＿」（裝置語音會念成底線）
//  11. 同一課不能有兩題問同一件事（題目跟答案都一樣；畫面會藏掉重複的，題數就變少）
//  12. 「在本課的讀音」要跟這一課字卡的音一樣（「曲項向天歌」的曲：題目 ㄑㄩ、字卡 ㄑㄩˇ）
// 用法：node scripts/check-quiz-bank.mjs [--content <資料夾>]
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { quizBankSpeech } from '../src/speech/quiz-bank-speech.ts';
import { loadSharedJson } from './shared-data.mjs';

const ZHUYIN = /^˙?[ㄅ-ㄩ]{1,3}[ˊˇˋ]?$/u;
const NOTE = /見課文|台詞|請寫出|（寫出|待補|TODO|undefined|null/u;
const BLANK = /[□＿]/u;
/** 題目前面的說明，不是句子（「選出正確的字」裡的「正」不算洩漏答案）。 */
const LEAD = /^(?:聽寫：)?(?:聽一聽，|請)?[選找]出(?:讀作?[ㄅ-ㄩˊˇˋ˙]+的字|正確的)[^：。]*(?:：|。例句：|。$)/u;

const norm = (z) => z.replace('·', '˙');

export function bodyOf(item) {
  return item.stem.replace(LEAD, '').replace(/（(?:空格讀音|選出正確)[^）]*）/gu, '');
}

/** 題目裡註明的讀音、放回答案的句子、那個字的位置；沒有註明讀音就回 null。 */
export function statedReading(item) {
  const { stem, type, answer, target } = item;
  let m;
  if (type === '注音選擇') {
    if ((m = /^選出□在這句中的注音：(.*)$/u.exec(stem))) return { zhuyin: answer, char: target, ...fill(m[1], target) };
    if ((m = /^「(.)」在本課例句「(.*)」中的讀音/u.exec(stem))) return { zhuyin: answer, char: m[1], ...find(m[2], m[1]) };
    if ((m = /^「(.*)」句中「(.)」的讀音/u.exec(stem))) return { zhuyin: answer, char: m[2], ...find(m[1], m[2]) };
    return null; // 「在本課的讀音」沒有句子，跟生字卡比（見下）
  }
  if ([...answer].length !== 1) return null;
  m = /讀(?:作|音：)?([ㄅ-ㄩˊˇˋ˙]+)/u.exec(stem);
  if (!m) return null;
  const body = bodyOf(item);
  return { zhuyin: m[1], char: answer, ...(BLANK.test(body) ? fill(body, answer) : { text: '', at: [] }) };
}
const fill = (body, char) => ({ text: body.replace(/[□＿]/gu, char), at: [...body].flatMap((c, i) => (BLANK.test(c) ? [i] : [])) });
const find = (text, char) => ({ text, at: [...text].flatMap((c, i) => (c === char ? [i] : [])) });

/** 句子裡蓋到這個位置、辭典有收的最長的詞，念這個字的音。 */
export function dictionaryReadings(text, at, words) {
  const chars = [...text];
  for (let n = Math.min(8, chars.length); n > 1; n--) {
    const hit = new Set();
    for (let i = Math.max(0, at - n + 1); i <= Math.min(at, chars.length - n); i++) {
      const z = words[chars.slice(i, i + n).join('')];
      for (const row of z ? [z].flat() : []) {
        const parts = row.split('.');
        if (parts.length === n) hit.add(parts[at - i]);
      }
    }
    if (hit.size) return [...hit];
  }
  return [];
}

/** 拼句題目裡的幾段、放回答案後的順序（例：'312'＝第一段其實是第三段）；對不起來回 null。 */
export function sentencePieces(item) {
  const m = /：([^：]*／[^：]*)$/u.exec(item.stem);
  if (!m) return null;
  const pieces = m[1].split('／').map((p) => p.replace(/[，。]$/u, ''));
  const plain = item.answer.replace(/。$/u, '');
  const at = pieces.map((p) => plain.indexOf(p));
  if (at.some((n) => n < 0) || !sameLetters(pieces.join(''), plain)) return null;
  const sorted = [...at].sort((a, b) => a - b);
  return { order: at.map((n) => sorted.indexOf(n) + 1).join(''), cuts: sorted.slice(1).map((n) => [...plain.slice(0, n)].length), plain };
}
const letters = (text) => [...text.replace(/[，。]/gu, '')].sort().join('');
const sameLetters = (a, b) => letters(a) === letters(b);

/** 照最長的詞一路切下去，回傳切口落在哪個詞中間；沒切到詞回 ''。 */
export function cutInsideWord(text, cut, words) {
  const chars = [...text];
  for (let i = 0; i < chars.length;) {
    let n = Math.min(6, chars.length - i);
    while (n > 1 && !words[chars.slice(i, i + n).join('')]) n--;
    if (cut > i && cut < i + n) return chars.slice(i, i + n).join('');
    i += n;
  }
  return '';
}

export function validateQuizBank({ lessons, choicesOf, words, charReadings, reviewed, alsoCorrect, cutWords, cutReviewed, speechOf = quizBankSpeech }) {
  const errors = [];
  const stats = { items: 0, zhuyinItems: 0, readingByWord: 0, readingSingle: 0, readingReviewed: 0 };
  const orders = {}; // 每冊、課裡第幾個拼句 → 各種擺法幾題
  for (const lesson of lessons) {
    let nth = 0;
    const asked = new Map();
    for (const item of lesson.quizBank ?? []) {
      stats.items++;
      const err = (code, text) => errors.push({ code, id: item.id, message: `${item.id} ${text}：${item.stem}` });
      const choices = choicesOf(lesson, item);
      const readings = (c) => charReadings[c] ?? [];
      if (choices.length !== 4 || new Set(choices).size !== 4 || !choices.includes(item.answer)) err('options', '選項不是四個不同的、或沒有答案');

      const zhuyin = choices.filter((c) => ZHUYIN.test(c)).length;
      if (item.type === '注音選擇') {
        stats.zhuyinItems++;
        if (zhuyin !== choices.length) err('zhuyin-options', `注音題的選項不是注音（${choices.join('、')}）`);
        if (item.ruby && item.ruby[item.blank]?.z !== item.answer) err('zhuyin-ruby', '答案跟句子標的注音不同');
      } else if (zhuyin) err('zhuyin-options', '不是注音題卻有注音選項');

      const speech = speechOf(item);
      if (speech.includes('＿')) err('speech-blank', '朗讀文字留著底線');
      if (item.type === '注音選擇') {
        if (!item.target) err('speech-answer', '選注音的題目沒寫問的是哪個字');
        else if (speech.includes(item.target) || speech.includes(item.answer)) err('speech-answer', `點我聽會把答案念出來「${speech}」`);
        else if (!speech.includes('□')) err('speech-answer', '朗讀文字沒有空格，聽不出問哪個字');
      } else if ((item.stem.match(/[ㄅ-ㄩˊˇˋ˙]+/gu) ?? []).some((z) => !speech.includes(z))) err('speech-reading', `要聽的讀音沒有念出來「${speech}」`);

      const question = `${item.stem}｜${item.answer}`;
      if (asked.has(question)) err('duplicate', `跟 ${asked.get(question)} 是同一題`);
      asked.set(question, item.id);

      if (NOTE.test(item.stem)) err('note', '題目裡留著備註或「寫出」');

      const body = bodyOf(item);
      if (!['注音選擇', '拼句'].includes(item.type) && !(item.type === '拼詞' && !BLANK.test(body)) && body.includes(item.answer)) {
        err('answer-visible', `題目看得到答案「${item.answer}」`);
      }

      if (['選詞填空', '拼詞'].includes(item.type) && [...(item.target ?? '')].length > 1) {
        if (item.answer !== item.target) err('whole-word', `答案「${item.answer}」不是整個詞「${item.target}」`);
        if (choices.some((c) => [...c].length < 2)) err('whole-word', '選項有單一個字');
        const blanks = (body.match(/□+/u) ?? [''])[0].length;
        if (blanks > 1 && blanks !== [...item.answer].length) err('blank-length', `空格 ${blanks} 個、答案 ${[...item.answer].length} 個字`);
      }
      if (item.sentence && ['選詞填空', '拼詞', '認字選擇', '聽寫'].includes(item.type) && !item.sentence.includes(item.answer)) {
        err('sentence', `完整句「${item.sentence}」裡沒有答案`);
      }

      for (const c of choices) if ([...c].length > 18) err('option-length', `選項 ${[...c].length} 個字，超過量過的 18 個字「${c}」`);

      if (item.type === '拼句' && !BLANK.test(item.stem)) {
        const cut = sentencePieces(item);
        if (!cut) err('sentence-pieces', '題目的幾段排不回答案');
        else {
          if (cut.order === '123') err('sentence-order', '題目已經照順序排好');
          for (const n of cut.cuts) {
            const word = cutInsideWord(cut.plain, n, cutWords);
            if (word && !cutReviewed.includes(`${item.id}｜${word}`)) err('sentence-cut', `從「${word}」中間切開`);
          }
          const key = `${lesson.id.replace(/-l\d+$/u, '')} 每課第 ${++nth} 題`;
          (orders[key] ??= []).push(cut.order);
        }
        for (const c of choices) if (!sameLetters(c, item.answer) || /^[A-Z-]+$/u.test(c)) err('sentence-options', `選項不是整句「${c}」`);
      }

      for (const c of alsoCorrect[item.id] ?? []) if (choices.includes(c)) err('also-correct', `「${c}」也算對`);

      const asksCard = /^「(.)」在本課的讀音/u.exec(item.stem);
      if (asksCard) {
        const card = (lesson.chars ?? []).find((c) => c.char === asksCard[1]);
        if (!card) err('card-reading', '這一課沒有這張字卡');
        else if (norm(card.zhuyin) !== norm(item.answer)) err('card-reading', `字卡念 ${card.zhuyin}，題目答案 ${item.answer}`);
      }

      const said = statedReading(item);
      if (!said) continue;
      if (!said.at.length) { // 只給讀音、沒有句子
        const twins = choices.filter((c) => c !== item.answer && readings(c).includes(said.zhuyin));
        if (twins.length) err('two-answers', `「${twins}」也念${said.zhuyin}`);
        if (!readings(said.char).includes(said.zhuyin) && reviewed[item.id] !== `${said.char}｜${said.zhuyin}`) err('reading', `「${said.char}」不念${said.zhuyin}`);
        continue;
      }
      const known = new Set(said.at.flatMap((i) => dictionaryReadings(said.text, i, words)));
      if (known.has(said.zhuyin)) stats.readingByWord++;
      else if (known.size) err('reading', `「${said.char}」在這句念${[...known]}，題目寫${said.zhuyin}`);
      else if (readings(said.char).length === 1 && readings(said.char)[0] === said.zhuyin) stats.readingSingle++;
      else if (reviewed[item.id] === `${said.text}｜${said.char}｜${said.zhuyin}`) stats.readingReviewed++;
      else err('reading-unreviewed', `「${said.char}」${said.zhuyin} 辭典沒有詞可查，要人看過這句再加進清單（${said.text}｜${said.char}｜${said.zhuyin}）`);
    }
  }
  for (const [key, list] of Object.entries(orders)) {
    const most = Math.max(...list.map((o) => list.filter((x) => x === o).length));
    if (list.length >= 5 && most / list.length > 0.7) errors.push({ code: 'sentence-order-fixed', id: key, message: `${key} 拼句 ${list.length} 題有 ${most} 題擺法一樣` });
  }
  return { errors, stats };
}

/** src/data/quiz-bank.ts quizBankChoices 的選項集合（順序無關）；測試會跟畫面用的那支比對。 */
export function quizBankOptions(lesson, item) {
  if (item.options?.length) return [...item.options];
  const pool = lesson.chars.map((c) => c.char).filter((c) => c !== item.answer);
  const picked = [];
  let seed = [...item.id].reduce((n, ch) => (n * 31 + ch.codePointAt(0)) >>> 0, 7);
  while (picked.length < 3 && pool.length) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    picked.push(pool.splice(seed % pool.length, 1)[0]);
  }
  return [item.answer, ...picked];
}

export function loadQuizBankInput(root, content = join(root, 'public/content')) {
  const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
  const extra = {};
  for (const f of ['quiz-bank-222-a.json', 'quiz-bank-222-b.json']) {
    for (const [id, items] of Object.entries(json(join(content, f)))) (extra[id] ??= []).push(...items);
  }
  const lessons = readdirSync(content).filter((f) => /-l\d+\.json$/.test(f)).sort().map((f) => {
    const lesson = json(join(content, f));
    return { ...lesson, quizBank: [...(lesson.quizBank ?? []), ...(extra[lesson.id] ?? [])] };
  });
  const dict = loadSharedJson('data/zhuyin-dict.json', root);
  const words = { ...dict.WD, ...json(join(root, 'data/ruby-concised.json')).words };
  // 切詞另外加上各課教的詞（「小島」辭典子集沒有收）
  const cutWords = { ...words };
  for (const l of lessons) for (const c of l.chars ?? []) for (const w of c.words ?? []) cutWords[typeof w === 'string' ? w : w.w] ??= true;
  const review = json(join(root, 'scripts/quiz-bank-reviewed.json'));
  return {
    lessons, choicesOf: quizBankOptions,
    words, cutWords,
    charReadings: dict.ZYT, reviewed: review.readings, alsoCorrect: review.alsoCorrect, cutReviewed: review.cutReviewed,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const at = process.argv.indexOf('--content');
  const { errors, stats } = validateQuizBank(loadQuizBankInput(root, at > 0 ? process.argv[at + 1] : undefined));
  const byCode = {};
  for (const e of errors) byCode[e.code] = (byCode[e.code] ?? 0) + 1;
  console.log(`check:quiz-bank ${JSON.stringify(stats)}`);
  if (errors.length) {
    for (const e of errors) console.error(`[${e.code}] ${e.message}`);
    console.error(`題庫檢查沒過：${errors.length} 件 ${JSON.stringify(byCode)}`);
    process.exit(1);
  }
  console.log('題庫檢查通過');
}
