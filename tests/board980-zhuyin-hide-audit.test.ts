import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

// 看板 #980：拼句注音默認隱藏＋全站作答關卡盤查（照 #850/#906）。
// 拿掉隱藏（opacity 改 1）、拿掉 1.2s transition、或讀屏標籤洩答都要 FAIL。
describe('#980 拼句注音默認隱藏、答錯浮現', () => {
  const flow = fs.readFileSync('src/screens/CharFlow.tsx', 'utf8');
  const css = fs.readFileSync('src/screens/clay-r4-sentence.css', 'utf8');
  const ruby = fs.readFileSync('src/components/Ruby.tsx', 'utf8');
  const story = fs.readFileSync('src/screens/Storybook.tsx', 'utf8');
  const quizBank = fs.readFileSync('src/screens/QuizBank.tsx', 'utf8');
  const dictation = fs.readFileSync('src/screens/DictationRecall.tsx', 'utf8');

  it('拼句 show+build 默認隱藏、答錯 1.2s 淡入浮現', () => {
    expect(flow).toContain('sentZhuyinRevealed');
    expect(flow).toContain('r4-sentence-stage');
    expect(flow).toMatch(/onWrong=\{\(\) => setSentZhuyinRevealed\(true\)\}/);
    expect(css).toContain('transition: opacity 1.2s ease');
    expect(css).toMatch(/\.r4-sentence-stage\.zhuyin-hidden \.ruby-zhuyin \{ opacity: 0; \}/);
    expect(css).toMatch(/\.r4-sentence-stage\.zhuyin-revealed \.ruby-zhuyin \{ opacity: 1; \}/);
    // 完成後例句注音顯示（教學回顧）
    expect(flow).toContain("sentPhase === 'done' || sentZhuyinRevealed");
  });

  it('換題/重進重置隱藏', () => {
    expect(flow).toMatch(/useEffect\(\(\) => \{ setSentZhuyinRevealed\(false\); \}, \[step, data\.char, sentIdx\]\)/);
    expect(flow).toMatch(/useEffect\(\(\) => \{ setZhuyinRevealed\(false\); \}, \[step, data\.char, wordIdx\]\)/);
  });

  it('作答處讀屏標籤不洩答：拼句 show/build、拼詞', () => {
    // 拼句 show RubyLine、build TileBoard 都帶 hideZhuyinLabel
    expect(flow.match(/hideZhuyinLabel=\{!sentZhuyinRevealed\}/g)?.length).toBeGreaterThanOrEqual(2);
    // 拼詞 TileBoard 補上（#850 只做視覺）
    expect(flow).toContain('hideZhuyinLabel={!zhuyinRevealed}');
    expect(ruby).toMatch(/hideZhuyinLabel = false/);
    expect(ruby).toContain('hideZhuyinLabel={hideZhuyinLabel}');
  });

  it('教學/閱讀與例外不誤傷', () => {
    // 故事書閱讀不套隱藏
    expect(story).not.toContain('zhuyin-hidden');
    expect(story).not.toContain('hideZhuyinLabel');
    // 題庫挑戰注音是題目本身（具名例外），不套隱藏
    expect(quizBank).not.toContain('zhuyin-hidden');
    // 默寫/總複習本來無注音顯示
    expect(dictation).not.toContain('ruby-zhuyin');
    // 隱藏規則只 scoped 在拼句 stage，不動全域 .ruby-zhuyin
    expect(css).not.toMatch(/^\.ruby-zhuyin \{ opacity: 0/m);
  });
});
