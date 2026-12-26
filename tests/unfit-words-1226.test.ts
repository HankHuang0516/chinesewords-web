import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// 不適合小孩的詞（性、喪葬、病名舊稱、酒、罵人話、歧視稱呼）不可以回到生字卡：清單在 data/card-fixes.json 的 unfit。
const DATA = ['card-fixes.json', 'ruby-concised.json', 'ruby-word-overrides.json', 'zhuyin-dict.json'];
const LESSON = 'hanlin-g6-a-l12.json'; // 「割」的拼詞原本是「閹割」

function copy() {
  const root = mkdtempSync(join(tmpdir(), 'unfit-'));
  mkdirSync(join(root, 'data')); mkdirSync(join(root, 'public/content'), { recursive: true });
  for (const f of DATA) cpSync(join('data', f), join(root, 'data', f));
  cpSync(join('public/content', LESSON), join(root, 'public/content', LESSON));
  // 小資料夾只放一課，把別課的清單拿掉
  const file = join(root, 'data/card-fixes.json');
  const spec = JSON.parse(readFileSync(file, 'utf8'));
  for (const k of ['readings', 'words', 'sentences']) spec[k] = spec[k].filter((r: { lesson: string }) => `${r.lesson}.json` === LESSON);
  writeFileSync(file, JSON.stringify(spec));
  return root;
}
const check = (root: string) => spawnSync('python3', ['tools/fix_cards.py', root, '--check'], { encoding: 'utf8' });

describe('不適合小孩的詞', () => {
  it('現在的生字卡都跟清單一致', () => {
    expect(execFileSync('python3', ['tools/fix_cards.py', '.', '--check'], { encoding: 'utf8' })).toContain('PASS');
  }, 60_000);

  it.each(['words', 'moreWords', 'textbookWords'])('把「拙荊」放回 %s 會被擋', (field) => {
    const root = copy();
    expect(check(root).status).toBe(0);
    const file = join(root, 'public/content', LESSON);
    const lesson = JSON.parse(readFileSync(file, 'utf8'));
    const card = lesson.chars[0];
    if (field === 'words') card.words[1] = { w: '拙荊', ruby: [{ c: '拙', z: 'ㄓㄨㄛˊ' }, { c: '荊', z: 'ㄐㄧㄥ' }] };
    else if (field === 'moreWords') card.moreWords.push(['拙荊', 'ㄓㄨㄛˊ.ㄐㄧㄥ']);
    else card.textbookWords.push('拙荊');
    writeFileSync(file, JSON.stringify(lesson));
    expect(check(root).status).toBe(1);
  });
});
