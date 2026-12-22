import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

// 看板 #829 第二輪：規則修好 2,400 處，也把 501 處原本正確的改錯（地球 ˙ㄉㄜ、成長 ㄔㄤˊ、睡著 ˙ㄓㄜ）。
// 這裡鎖住「正確的不能被動到」：每一句標對的音放進去，規則一個都不能改；再把其中一個音標錯，看規則會不會照樣改掉。
const S = (text: string) => ({ ruby: text.split(' ').map(x => ({ c: x[0], z: x.slice(1) || null })) });
const right: Record<string, string> = {
  地球: '我ㄨㄛˇ 們ㄇㄣˊ 愛ㄞˋ 地ㄉㄧˋ 球ㄑㄧㄡˊ',
  掃地: '他ㄊㄚ 在ㄗㄞˋ 掃ㄙㄠˇ 地ㄉㄧˋ',
  '高興地（副詞）': '他ㄊㄚ 高ㄍㄠ 興ㄒㄧㄥˋ 地˙ㄉㄜ 笑ㄒㄧㄠˋ',
  成長: '小ㄒㄧㄠˇ 樹ㄕㄨˋ 成ㄔㄥˊ 長ㄓㄤˇ',
  '排成長龍（不是「成長」）': '排ㄆㄞˊ 成ㄔㄥˊ 長ㄔㄤˊ 龍ㄌㄨㄥˊ',
  到處: '到ㄉㄠˋ 處ㄔㄨˋ 都ㄉㄡ 是ㄕˋ',
  '受到處罰（不是「到處」）': '受ㄕㄡˋ 到ㄉㄠˋ 處ㄔㄨˇ 罰ㄈㄚˊ',
  目的地: '目ㄇㄨˋ 的ㄉㄧˋ 地ㄉㄧˋ',
  '奪目的（不是「目的」）': '奪ㄉㄨㄛˊ 目ㄇㄨˋ 的˙ㄉㄜ 花ㄏㄨㄚ',
  睡著了: '睡ㄕㄨㄟˋ 著ㄓㄠˊ 了˙ㄌㄜ',
  '看著書（不是「著書」）': '看ㄎㄢˋ 著˙ㄓㄜ 書ㄕㄨ',
  著涼: '他ㄊㄚ 著ㄓㄠ 涼ㄌㄧㄤˊ 了˙ㄌㄜ',
  '乘著涼風（不是「著涼」）': '乘ㄔㄥˊ 著˙ㄓㄜ 涼ㄌㄧㄤˊ 風ㄈㄥ',
  執著: '他ㄊㄚ 很ㄏㄣˇ 執ㄓˊ 著ㄓㄨㄛˊ',
  難得: '真ㄓㄣ 難ㄋㄢˊ 得ㄉㄜˊ',
  期待: '很ㄏㄣˇ 期ㄑㄧˊ 待ㄉㄞˋ',
  祥和: '一ㄧˊ 片ㄆㄧㄢˋ 祥ㄒㄧㄤˊ 和ㄏㄜˊ',
  慢慢: '慢ㄇㄢˋ 慢ㄇㄢˋ 走ㄗㄡˇ',
};

function check(sentences: string[]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ruby829-'));
  try {
    fs.mkdirSync(path.join(dir, 'public/content'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'data'));
    for (const f of ['ruby-word-overrides.json', 'zhuyin-dict.json', 'ruby-concised.json']) fs.copyFileSync(`data/${f}`, path.join(dir, 'data', f));
    fs.writeFileSync(path.join(dir, 'public/content/x.json'), JSON.stringify(sentences.map(S), null, 1));
    try {
      return execFileSync('python3', ['tools/fix_ruby.py', dir, '--check'], { encoding: 'utf8' });
    } catch (e) {
      return String((e as { stdout?: string }).stdout);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

describe('board829 正確的注音不能被規則改掉', () => {
  it('每一句標對的都不動', () => {
    expect(check(Object.values(right))).toContain('PASS');
  }, 30000);

  it('同樣的詞標錯了照樣擋下', () => {
    const out = check([right['成長'].replace('ㄓㄤˇ', 'ㄔㄤˊ'), right['到處'].replace('ㄔㄨˋ', 'ㄔㄨˇ'), right['慢慢'].replace('慢ㄇㄢˋ 走', '慢˙ㄇㄢ 走')]);
    expect(out).toContain('FAIL');
    expect(out).toContain('長 ㄔㄤˊ->ㄓㄤˇ');
    expect(out).toContain('處 ㄔㄨˇ->ㄔㄨˋ');
    expect(out).toContain('慢 ˙ㄇㄢ->ㄇㄢˋ');
  }, 30000);
});
