import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// 看板 #835：#829 的判定表寫「要改」的有 541 處沒改到，fix_ruby.py --check 照樣 PASS。
// check_ruby_dict.py 直接拿成品跟字典比；這裡確認它真的抓得到那些漏掉的，也不會誤擋切詞相近的句子。
const S = (text: string) => ({ ruby: text.split(' ').map((x) => ({ c: x[0], z: x.slice(1) || null })) });
function check(...sentences: string[]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ruby835-'));
  try {
    fs.mkdirSync(path.join(dir, 'public/content'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'data'));
    for (const f of ['ruby-word-overrides.json', 'zhuyin-dict.json', 'ruby-dict-allow.json']) fs.copyFileSync(`data/${f}`, path.join(dir, 'data', f));
    fs.writeFileSync(path.join(dir, 'public/content/x.json'), JSON.stringify(sentences.map(S)));
    const r = spawnSync('python3', ['tools/check_ruby_dict.py', '--root', dir], { encoding: 'utf8' });
    return { code: r.status, out: r.stdout };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe('board835 注音對字典', () => {
  it('現行課文 0 處不同', () => {
    const r = spawnSync('python3', ['tools/check_ruby_dict.py'], { encoding: 'utf8' });
    expect(r.stdout).toContain('PASS');
    expect(r.status).toBe(0);
  }, 60000);

  it.each([
    ['彈琴', '彈ㄉㄢˋ 琴ㄑㄧㄣˊ'],
    ['長頸鹿', '長ㄓㄤˇ 頸ㄐㄧㄥˇ 鹿ㄌㄨˋ'],
    ['滑倒', '滑ㄏㄨㄚˊ 倒ㄉㄠˋ'],
    ['教室', '教ㄐㄧㄠ 室ㄕˋ'],
    ['相信', '我ㄨㄛˇ 相ㄒㄧㄤˋ 信ㄒㄧㄣˋ 你ㄋㄧˇ'],
    ['地球', '地˙ㄉㄜ 球ㄑㄧㄡˊ'],
    ['沒有標音', '螃ㄆㄤˊ 蟹ㄒㄧㄝˋ 的˙ㄉㄜ 螯'],
    ['輕聲符號', '好ㄏㄠˇ 吧ㄅㄚ˙'],
  ])('標錯會擋下：%s', (_, s) => expect(check(s).code).toBe(1), 20000);

  it('切詞相近的句子不誤擋', () => {
    const r = check(
      '看ㄎㄢˋ 著˙ㄓㄜ 魔ㄇㄛˊ 術ㄕㄨˋ', '導ㄉㄠˇ 遊ㄧㄡˊ 說ㄕㄨㄛ', '她ㄊㄚ 穿ㄔㄨㄢ 著˙ㄓㄜ 裙ㄑㄩㄣˊ 子˙ㄗ', '她ㄊㄚ 的˙ㄉㄜ 穿ㄔㄨㄢ 著ㄓㄨㄛˊ',
      '好ㄏㄠˇ 奇ㄑㄧˊ 怪ㄍㄨㄞˋ', '火ㄏㄨㄛˇ 車ㄔㄜ 行ㄒㄧㄥˊ 駛ㄕˇ', '三ㄙㄢ 里ㄌㄧˇ 長ㄔㄤˊ',
    );
    expect(r.out).toContain('PASS');
  }, 20000);
});
