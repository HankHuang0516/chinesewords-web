import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { SHORT_QUIZ_GROUPS } from '../scripts/check-content.mjs';
import { lessonArtId } from '../src/art/Art';

type Item = { sentence: string; blank: number; answer: string; options: string[]; art: string };
type Content = { id: string; quizzes: { items: Item[] }[]; chars: { sentences?: { text: string; art: string }[] }[] };

const lessons = readdirSync('public/content')
  .filter((f) => /^(k1b?-\d+|(hanlin|nani)-g\d-[ab]-l\d+)\.json$/.test(f))
  .map((f) => JSON.parse(readFileSync(`public/content/${f}`, 'utf8')) as Content);
const stem = (t: Item) => `${t.sentence.slice(0, t.blank)}＿${t.sentence.slice(t.blank + 1)}`.replace(/。$/, '');
const itemsOf = (l: Content) => l.quizzes.flatMap((q) => q.items);

// 同一句長題幹到處換一個字當答案（「妹妹指著招牌上的＿，開心地說她認得這個字」），四個選項一定都說得通，沒辦法作答。
// 「我＿媽媽」「小貓＿在紙箱裡睡覺」這種短句各課自己寫到一樣很正常，看圖就能答，所以只看 10 個字以上的。
export function repeatedStems(all: Content[]): string[] {
  const seen = new Map<string, Set<string>>();
  for (const l of all) for (const t of itemsOf(l)) {
    const k = stem(t);
    if ([...k].length >= 10) seen.set(k, (seen.get(k) ?? new Set()).add(l.id));
  }
  return [...seen].filter(([, ids]) => ids.size >= 3).map(([k]) => k);
}

it('同一句題幹不會在 3 課以上只換一個字重複出現', () => {
  expect(lessons.length).toBe(292);
  expect(repeatedStems(lessons)).toEqual([]);
});

it('負控：三課共用同一句長題幹會被抓到', () => {
  const make = (id: string, c: string): Content => ({
    id, chars: [],
    quizzes: [{ items: [{ sentence: `妹妹指著招牌上的${c}，開心地說她認得這個字`, blank: 8, answer: c, options: [c], art: '' }] }],
  });
  expect(repeatedStems([make('a', '骨'), make('b', '粥')])).toEqual([]);
  expect(repeatedStems([make('a', '骨'), make('b', '粥'), make('c', '煮')])).toHaveLength(1);
});

it('南一四年級每一回至少 3 題，不足 5 題的回合只有名單上這些', () => {
  const short: Record<string, Record<number, number>> = {};
  for (const l of lessons) l.quizzes.forEach((q, i) => {
    expect(q.items.length, `${l.id} 第 ${i + 1} 回`).toBeGreaterThanOrEqual(3);
    if (q.items.length < 5) (short[l.id] ??= {})[i] = q.items.length;
  });
  expect(short).toEqual(SHORT_QUIZ_GROUPS);
});

// 圖和句子的對應逐張打開看過才鎖。左右手看的是圖中女孩自己的左右手（她面向我們，舉畫面右邊那隻＝她的左手）。
const PICTURES: [string, string, string][] = [
  ['k1-01', '左手拍一下', '2261661e6dd3358a 2bdc2ccf868d8bf1'],
  ['k1-01', '右手拍一下', '469a1092e0b1ddec 1dd17fe3e8d92d88'],
  ['k1-01', '左手上，右手下', 'd8b609588e67c2c2 25d724b7dfbed667 4aecc6775fdfb29e'],
  ['k1-01', '右手上，左手下', '96e96f499d8e544d'],
  ['hanlin-g2-a-l10', '小狗張開嘴巴打哈欠', 'c4c43e0cd812061e'],
  ['hanlin-g2-a-l10', '風一吹，樹葉搖來搖去', '58b79364eb26ebe3'],
  ['hanlin-g2-a-l10', '一百元可以買兩本筆記本', 'f85aeed5ad34eac0'],
  ['hanlin-g2-a-l10', '哥哥教我騎腳踏車', '8302a8da07f5653a'],
  ['nani-g3-b-l01', '蝴蝶拍著翅膀飛過花園', '1235899ed3e71a37'],
  ['nani-g3-b-l01', '我的鼻子聞到麵包的香味', '2be6a240820bd787'],
  ['nani-g6-a-l03', '淨水器能過濾。', 'b86560830e23b6c2'],
  ['nani-g6-a-l03', '溪水潺潺流。', '420aa9816fb75d95'],
  ['nani-g6-a-l03', '夜裡很孤寂。', 'a65eb812117066aa'],
  ['nani-g6-a-l03', '他扶著籬笆。', 'ad8f04e94d69c438'],
];

it.each(PICTURES)('%s「%s」用的是看過的那張圖', (id, sentence, sha) => {
  const l = lessons.find((x) => x.id === id)!;
  const arts = new Set([
    ...itemsOf(l).filter((t) => t.sentence === sentence).map((t) => t.art),
    ...l.chars.flatMap((c) => c.sentences ?? []).filter((s) => s.text === sentence).map((s) => s.art),
  ]);
  const hashes = [...arts].map((a) =>
    createHash('sha256').update(readFileSync(`public/art/${lessonArtId(id, a)}.webp`)).digest('hex').slice(0, 16));
  expect(hashes.sort()).toEqual(sha.split(' ').sort());
});

// 只有兩個字、湊不成詞的題目（「雞帶」「傷膝」），和整理時的註記（「（鵝鑾鼻詩）」）都不可以出現在題目裡。
it('題目不留整理註記，也沒有不成詞的兩字題', () => {
  const all = lessons.flatMap((l) => itemsOf(l).map((t) => t.sentence));
  expect(all.filter((s) => /[（）()]/.test(s))).toEqual([]);
  for (const s of ['雞帶', '傷膝', '這部', '沉到', '秦朝是中國第一個朝代。']) expect(all).not.toContain(s);
});

// 填進去也通、看圖也分不出來的選項，不可以再放回來。
const ALSO_RIGHT: [string, string, string, string][] = [
  ['k1b-10', '弟弟＿來了', '跑', '跳'],
  ['nani-g1-b-l10', '＿邊有樹', '西', '東'],
  ['k1-05', '門＿有人', '裡', '外'],
  ['hanlin-g1-b-l01', '花園好＿', '美', '綠'],
  ['hanlin-g1-b-l05', '你＿走', '先', '再'],
  ['hanlin-g1-b-l10', '羊＿小草', '咬', '吃'],
  ['hanlin-g1-b-l10', '羊＿青草', '吃', '咬'],
  ['hanlin-g2-a-l02', '我有一本＿的故事書', '新', '老'],
  ['hanlin-g2-a-l08', '月亮今晚看起來又＿又亮', '圓', '白'],
  ['hanlin-g2-b-l06', '＿球比賽大家都很努力', '足', '踢'],
  ['k1-01', '左手拍＿手', '右', '拍'],
  ['k1-04', '我＿你玩', '找', '看拉'],
  ['k1-04', '我看到兩隻＿蛙', '青', '小'],
  ['k1b-02', '你＿一點', '快', '輕唱'],
  ['k1b-10', '我很好＿', '奇', '笑'],
  ['k1b-10', '＿得好快', '跑', '跳'],
  ['nani-g1-b-l01', '＿裡有花', '土', '草'],
  ['nani-g1-b-l02', '我＿媽媽', '問', '看'],
  ['nani-g1-b-l06', '我＿家了', '回', '想'],
  ['nani-g1-b-l07', '我＿畫給老師', '送', '畫愛'],
  ['nani-g1-b-l07', '我＿好了', '寫', '畫送'],
  ['nani-g1-b-l11', '水＿一圈圈', '波', '紋'],
  ['nani-g1-b-l12', '＿子長大了', '種', '葉瓜'],
  ['nani-g2-a-l07', '＿風吹來了', '北', '夜晚'],
  ['nani-g2-a-l07', '＿風吹樹葉', '北', '夜晚'],
  ['nani-g2-a-l08', '鹿＿真漂亮', '角', '腳'],
];

it.each(ALSO_RIGHT)('%s「%s」答 %s，選項沒有也說得通的 %s', (id, s, answer, bad) => {
  const found = itemsOf(lessons.find((x) => x.id === id)!).filter((t) => stem(t) === s && t.answer === answer);
  expect(found.length).toBeGreaterThan(0);
  for (const t of found) {
    expect(t.options).toContain(answer);
    expect(new Set(t.options).size).toBe(4);
    for (const c of bad) expect(t.options).not.toContain(c);
  }
});
