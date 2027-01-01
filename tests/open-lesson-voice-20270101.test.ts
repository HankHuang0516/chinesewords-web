import { existsSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { quizBankSpeech } from '../src/speech/quiz-bank-speech';
import { recordingTexts } from '../src/speech/voice-library';

// 2027-01-01：康軒二下 12 課（看板 1547）錄音還缺 348 句就標成開放（ready:true），孩子會聽到裝置內建語音（裝置沒有中文語音就完全沒聲音），原本的檢查沒有擋。
// 規則：新開放的課，字、詞、句、故事、測驗要念的每一句都要有音檔。
// 題庫挑戰「點我聽」念的題目（含進課時併入的補充題）也算，缺幾句另外記在 quizBank，跟課文分開數。
// 2027-01-01 加入題庫是檢查範圍變大，不是錄音變少：原本沒檢查到的舊缺口一次記進來，之後兩邊都只能變少。
// 更早開放、本來就有缺的課記在 tools/open-lesson-voice-baseline.json（課→還缺幾句）：只能變少，不能變多；補完就把那一課刪掉。
type BankItem = { type: string; stem: string; target?: string };
type Lesson = { chars: { say: string; words: { w: string }[]; sentences: { text: string }[] }[]; story: { pages: { text: string }[] }; quizzes: { items?: { sentence: string }[] }[]; quizBank?: BankItem[] };
const json = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const { lesson: BASELINE, quizBank: BANK_BASELINE } = json('tools/open-lesson-voice-baseline.json') as Record<'lesson' | 'quizBank', Record<string, number>>;

const spoken = (d: Lesson) => new Set([
  ...d.chars.flatMap((c) => [c.say, ...c.words.map((w) => w.w), ...c.sentences.map((s) => s.text)]),
  ...d.story.pages.map((p) => p.text), ...d.quizzes.flatMap((q) => (q.items ?? []).map((i) => i.sentence)),
].filter(Boolean));
// 跟 App 同一套找法：句尾標點不同算同一句
const missing = (texts: Set<string>, voiced: Set<string>) => [...texts].filter((t) => !recordingTexts(t).some((k) => voiced.has(k)));
const silent = (d: Lesson, voiced: Set<string>) => missing(spoken(d), voiced);
// 題庫：課檔裡的加上進課時併入的補充題（同 src/data/load.ts）
const supplement = ['a', 'b'].map((x) => json(`public/content/quiz-bank-222-${x}.json`) as Record<string, BankItem[]>);
const bankSpoken = (id: string, d: Lesson) => new Set([...(d.quizBank ?? []), ...supplement.flatMap((s) => s[id] ?? [])].map(quizBankSpeech).filter(Boolean));
const overdue = (id: string, count: number, base: Record<string, number>) => count > (base[id] ?? 0);

it('開放的課每一句都有聲音，舊缺口只能變少', () => {
  // 跟 App 一樣只查「這一課的索引」和 common，而且檔案真的在
  const files = (scope: string) => { const p = `public/voice/${scope}/index.json`; return existsSync(p) ? Object.entries(json(p).files as Record<string, string>) : []; };
  const voicedIn = (id: string) => new Set([...files(id), ...common].filter(([, f]) => existsSync(`public/voice/${f}`) || existsSync(`public/voice/${f}.b64`)).map(([t]) => t));
  const common = files('common');
  const index = json('public/content/index.json') as { grades: { terms: { lessons: { id: string; ready?: boolean }[] }[] }[] };
  const open = index.grades.flatMap((g) => g.terms.flatMap((t) => t.lessons)).filter((l) => l.ready);
  expect(open.length).toBeGreaterThanOrEqual(292);
  let bankTotal = 0;
  const bad = open.flatMap(({ id }) => {
    const d = json(`public/content/${id}.json`) as Lesson, voiced = voicedIn(id);
    bankTotal += bankSpoken(id, d).size;
    return ([['', silent(d, voiced), BASELINE], ['題庫', missing(bankSpoken(id, d), voiced), BANK_BASELINE]] as const).flatMap(([name, miss, base]) =>
      overdue(id, miss.length, base) ? [`${id} 已開放但${name}缺 ${miss.length} 句聲音（最多 ${base[id] ?? 0}）：${miss.slice(0, 3).join('／')}。先把 ready 改 false，錄音齊了再開`] : []);
  });
  expect(bad).toEqual([]);
  expect(bankTotal).toBeGreaterThan(3000); // 題庫真的有數到（含補充題）
  // 故意弄壞要抓得到：新課少一句、舊課變多
  const sample = json('public/content/nani-g2-a-l03.json') as Lesson, one = sample.chars[0]!.say;
  expect(silent(sample, new Set([...spoken(sample)].filter((t) => t !== one)))).toEqual([one]);
  expect(overdue('kangxuan-g2-b-l01', 1, BASELINE)).toBe(true);
  expect(overdue('nani-g4-a-l01', (BASELINE['nani-g4-a-l01'] ?? 0) + 1, BASELINE)).toBe(true);
  expect(overdue('nani-g4-a-l01', BASELINE['nani-g4-a-l01'] ?? 0, BASELINE)).toBe(false);
  const bank = bankSpoken('nani-g2-a-l03', sample), want = [...bank][0]!;
  expect(missing(bank, new Set([...bank].filter((t) => t !== want)))).toEqual([want]);
  expect(overdue('kangxuan-g2-b-l01', 1, BANK_BASELINE)).toBe(true);
});
