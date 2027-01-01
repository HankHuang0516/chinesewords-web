// 2026-12-26 逐字對教育部筆順學習網：236 個字的先後或方向是大陸寫法（忄、艹、馬、戈、戶、母…），整類改掉。
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Lesson } from '../src/data/types';
import { readJsonShared } from '../scripts/shared-data.mjs';

type Medians = number[][][];
const json = (path: string) => readJsonShared(path);
const files = readdirSync('public/content').filter((f) => /\d\d\.json$/.test(f));
const lessons: Lesson[] = files.map((f) => json(`public/content/${f}`));
const cards = lessons.flatMap((l) => l.chars.map((c) => ({ id: l.id, char: c.char, medians: c.hanziWriter.medians as Medians })));
const rules = json('data/stroke-order.json') as { like: { ref: string; strokes: [number, number]; chars: Record<string, number> }[]; left_to_right: Record<string, number[]>; right_to_left: Record<string, number[]> };
const g0v = (m: Medians) => m.flat().filter(([x, y]) => x % 4 === 0 && (900 - y) % 4 === 0).length * 2 > m.flat().length;
const first = (char: string) => cards.find((c) => c.char === char)!.medians;
const width = (s: number[][]) => Math.abs(s[s.length - 1][0] - s[0][0]);
const height = (s: number[][]) => Math.abs(s[s.length - 1][1] - s[0][1]);

/** 每一筆的中點（框成一樣大）最像對方的第幾筆：先後一樣時，換任兩筆都只會更不像。 */
function sameOrder(a: Medians, b: Medians) {
  const unit = (m: Medians) => {
    const [xs, ys] = [0, 1].map((k) => m.flat().map((p) => p[k]));
    const [x, y, w, h] = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs) || 1, Math.max(...ys) - Math.min(...ys) || 1];
    return m.map((s) => [...Array(5).keys()].flatMap((k) => { const p = s[Math.round((k / 4) * (s.length - 1))]; return [(p[0] - x) / w, (p[1] - y) / h]; }));
  };
  const [p, q] = [unit(a), unit(b)];
  const far = (i: number, j: number) => Math.min(...[q[j], [8, 9, 6, 7, 4, 5, 2, 3, 0, 1].map((k) => q[j][k])].map((t) => Math.hypot(...t.map((v, k) => v - p[i][k]))));
  for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++) if (far(i, i) + far(j, j) > far(i, j) + far(j, i) + 0.35) return false;
  return true;
}

describe('筆順照教育部', () => {
  it('部件的先後跟標準那個字一樣', () => {
    const wrong = rules.like.flatMap(({ ref, strokes: [from, to], chars }) => {
      const standard = cards.find((c) => c.char === ref)!.medians.slice(from - 1, to);
      return Object.entries(chars).flatMap(([char, at]) => cards.filter((c) => c.char === char)
        .filter((c) => !sameOrder(c.medians.slice(at - 1, at + to - from), standard)).map((c) => `${c.id} ${char}`));
    });
    expect(wrong).toEqual([]);
  });

  it('同一個字在不同課，先後一樣', () => {
    expect(cards.filter((c) => !sameOrder(c.medians, first(c.char))).map((c) => `${c.id} ${c.char}`)).toEqual([]);
  });

  it('筆數一樣、字形不同的（蔬、吶、篇、電…），每一課都用同一份', () => {
    const { copy_same_count: chars } = json('data/stroke-fixes.json') as { copy_same_count: string };
    expect(chars).toBe('吶蔬篇扁啟淚閱電雲霧霞零雷需靈懶厲皺敏淺插狹盤嚮瘦仍憾舊'); // 2027-01-01 康軒四下新課懶厲皺敏淺插狹盤、2027-01-02 第8-12課嚮瘦仍憾舊照既有課同一份
    for (const ch of chars) expect(new Set(cards.filter((c) => c.char === ch).map((c) => JSON.stringify(c.medians))).size, ch).toBe(1);
  });

  it('字形照標準：戶第一筆是撇、兌上半是八、內裡面是入、雨的左下和右上兩點往外撇', () => {
    const go = (m: number[][]) => [Math.sign(m[m.length - 1][0] - m[0][0]), Math.sign(m[m.length - 1][1] - m[0][1])].join();
    const [leftDown, rightDown, rightUp] = ['-1,-1', '1,-1', '1,1'];
    const wrong: string[] = [];
    const each = (at: Record<string, number>, ok: (m: Medians, k: number) => boolean) => {
      for (const [char, k] of Object.entries(at)) {
        const list = cards.filter((c) => c.char === char);
        if (!list.length) wrong.push(`沒有 ${char}`);
        for (const c of list) if (!ok(c.medians, k - 1)) wrong.push(`${c.id} ${char}`);
      }
    };
    each({ 戶: 1, 妒: 4, 扇: 1, 搧: 4, 翩: 1, 顧: 1, 偏: 3, 編: 7, 篇: 7, 扁: 1, 啟: 1, 淚: 4, 房: 1, 肩: 1, 騙: 11, 遍: 1, 所: 1 }, (m, k) => go(m[k]) === leftDown);
    each({ 閱: 9, 銳: 9, 蛻: 7, 脫: 5, 說: 8, 悅: 4 }, (m, k) => go(m[k]) === leftDown && go(m[k + 1]) === rightDown);
    each({ 內: 3, 納: 9, 吶: 6 }, (m, k) => go(m[k]) === leftDown && go(m[k + 1]) === rightDown && m[k + 1][0][1] > m[k][0][1] + 150);
    each({ 雨: 6, 雪: 6, 雲: 6, 電: 6, 雷: 6, 零: 6, 霧: 6, 靈: 6, 霞: 6, 需: 6, 震: 6, 霜: 6, 霄: 6, 露: 6, 懦: 9, 蕾: 10 }, (m, k) => go(m[k]) === rightUp && go(m[k + 1]) === leftDown);
    expect(wrong).toEqual([]);
  });

  it('幾個最常見的：忄 第二筆是長豎、馬第一筆是豎、艹 第三筆是橫、匕的第一筆由左到右', () => {
    for (const ch of '情性怪快忙懂') expect(height(first(ch)[1]), ch).toBeGreaterThan(400);
    for (const ch of '馬騎駛驗') expect(height(first(ch)[0]), ch).toBeGreaterThan(width(first(ch)[0]));
    for (const ch of '花草藥藝蘿') expect(width(first(ch)[2]), ch).toBeGreaterThan(height(first(ch)[2]));
    for (const [name, sign] of [['left_to_right', 1], ['right_to_left', -1]] as const) {
      for (const [char, strokes] of Object.entries(rules[name])) for (const c of cards.filter((x) => x.char === char)) for (const k of strokes) {
        const s = c.medians[k - 1];
        expect((s[s.length - 1][0] - s[0][0]) * sign, `${c.id} ${char} 第 ${k} 筆`).toBeGreaterThan(0);
      }
    }
  });

  it('舊的寫法（性：點、點、豎）會被擋；沒對過筆順的新字也會被擋', () => {
    const root = mkdtempSync(join(tmpdir(), 'stroke-order-'));
    try {
      mkdirSync(join(root, 'data')); mkdirSync(join(root, 'public/content'), { recursive: true });
      for (const f of ['stroke-fixes.json', 'stroke-order.json', 'stroke-shapes.json', 'other-readings.json']) copyFileSync(`data/${f}`, join(root, 'data', f));
      const take = (char: string) => lessons.flatMap((l) => l.chars).find((c) => c.char === char)!;
      const run = (chars: unknown[]) => {
        writeFileSync(join(root, 'public/content/x-01.json'), JSON.stringify({ id: 'x-01', chars }));
        return spawnSync('python3', ['tools/fix_char_pages.py', root, '--check'], { encoding: 'utf8' });
      };
      const [qing, xing] = [take('情'), structuredClone(take('性'))];
      expect(run([qing, xing]).status).toBe(0);
      for (const list of [xing.hanziWriter.strokes, xing.hanziWriter.medians] as unknown[][]) [list[1], list[2]] = [list[2], list[1]];
      expect(run([qing, xing]).stdout).toContain('性 幾畫／筆順');
      const order = json('data/stroke-order.json');
      const school = [...(order.checked as string)].find((ch) => ch !== '性' && !rules.like.some((r) => ch in r.chars))!;
      writeFileSync(join(root, 'data/stroke-order.json'), JSON.stringify({ ...order, checked: order.checked.replace(school, '') }));
      expect(run([take(school)]).stdout).toContain('還沒對過教育部的先後');
    } finally { rmSync(root, { recursive: true, force: true }); }
    expect(execFileSync('python3', ['tools/fix_char_pages.py', '.', '--check'], { encoding: 'utf8' })).toContain('PASS');
  });

  it('全部的課都沒有 g0v 的筆順（沒有授權條款），產生課檔的腳本和原始資料也不帶進來', () => {
    expect(cards.filter((c) => g0v(c.medians)).map((c) => `${c.id} ${c.char}`)).toEqual([]);
    expect(readFileSync('data/k1-lessons.json', 'utf8')).not.toMatch(/"(hanziWriter|strokes|medians)"/);
    const scripts = readdirSync('tools').filter((f) => /^(build|extract|integrate)_.*\.(py|mjs)$/.test(f));
    expect(scripts.length).toBeGreaterThan(8);
    expect(scripts.filter((f) => /SRAW|OLRAW|int\(s, 36\)/.test(readFileSync(`tools/${f}`, 'utf8')))).toEqual([]);   // kids-chinese 轉存的線條用這種寫法解開
  });

  it('g0v 的筆順放進課檔會被擋下', () => {
    const root = mkdtempSync(join(tmpdir(), 'stroke-source-'));
    try {
      mkdirSync(join(root, 'data')); mkdirSync(join(root, 'public/content'), { recursive: true });
      for (const f of ['stroke-fixes.json', 'stroke-order.json', 'stroke-shapes.json', 'other-readings.json']) copyFileSync(`data/${f}`, join(root, 'data', f));
      const good = lessons.flatMap((l) => l.chars).find((c) => c.char === '拍')!; const bad = structuredClone(good);
      bad.hanziWriter.medians = bad.hanziWriter.medians.map((m) => m.map(([x, y]) => [Math.round(x / 4) * 4, Math.round(y / 4) * 4])) as typeof bad.hanziWriter.medians;
      const run = (chars: unknown[]) => {
        writeFileSync(join(root, 'public/content/x-01.json'), JSON.stringify({ id: 'x-01', chars }));
        return spawnSync('python3', ['tools/fix_char_pages.py', root, '--check'], { encoding: 'utf8' });
      };
      const blocked = run([bad]);
      expect(blocked.status).toBe(1);
      expect(blocked.stdout).toContain('拍 用了 g0v 的筆順，不可以用');
      expect(run([good]).stdout).not.toContain('g0v');
    } finally { rmSync(root, { recursive: true, force: true }); }
  });

  it('筆順資料的授權全文跟網站一起發布，內容不能改', () => {
    const text = readFileSync('public/licenses/ARPHICPL.TXT', 'utf8');
    expect(createHash('sha256').update(text).digest('hex')).toBe('5590533436c70f10f2f524ee61456238c290175c6662fbe1c700b5f038a6d328');
    expect(readFileSync('NOTICE.md', 'utf8')).toContain('public/licenses/ARPHICPL.TXT');
  });
});
