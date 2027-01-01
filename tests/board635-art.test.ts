import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { execSync } from 'node:child_process';

// 看板 #635：全站美術需求逐筆對帳（cover＋句子圖＋測驗圖＋故事圖），
// 缺圖必失敗；.webp 實檔或 .webp.b64（assets.decode 還原）皆算入檔。
const root = join(__dirname, '..');
function artHash(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36).padStart(7, '0');
}

describe('#635 缺圖全數對帳', () => {
  it('需求逐筆皆有圖，未解釋 0', () => {
    const index = JSON.parse(readFileSync(join(root, 'public/content/index.json'), 'utf8'));
    const lessons = index.grades.flatMap((g: any) => g.terms.flatMap((t: any) => t.lessons)).filter((l: any) => l.ready); // ready:false 未開放課圖待生成管線，不計需求
    const demand = new Map<string, string>();
    for (const l of lessons) {
      demand.set(`${l.id}/cover`, l.id);
      const j = JSON.parse(readFileSync(join(root, `public/content/${l.id}.json`), 'utf8'));
      for (const c of j.chars ?? []) for (const s of c.sentences ?? [])
        if (s.art) demand.set(`${l.id}/${artHash(s.art)}`, l.id);
      for (const q of j.quizzes ?? []) for (const i of q.items ?? [])
        if (i.art) demand.set(`${l.id}/${artHash(i.art)}`, l.id);
      (j.story?.pages ?? []).forEach((p: any, i: number) => {
        const a = `故事《${j.story.title}》第${i + 1}頁：${p.text}`;
        demand.set(`${l.id}/${artHash(a)}`, l.id);
      });
    }
    // 既有圖以 git tree 為準（sparse checkout 本機未展開全圖），新圖以工作樹 .webp/.b64 為準。
    let tree = new Set<string>();
    try {
      tree = new Set(execSync('git ls-tree -r --name-only HEAD public/art', { cwd: root })
        .toString().trim().split('\n'));
    } catch { /* 無 git 時只看工作樹 */ }
    const missing = [...demand.keys()].filter((id) =>
      !tree.has(`public/art/${id}.webp`) &&
      !existsSync(join(root, `public/art/${id}.webp`)) &&
      !existsSync(join(root, `public/art/${id}.webp.b64`)));
    expect({ demand: demand.size, missing: missing.slice(0, 20), missingCount: missing.length })
      .toEqual({ demand: demand.size, missing: [], missingCount: 0 });
  });
});
