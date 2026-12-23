import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

// 看板 #906：小測驗注音默認隱藏、選錯後慢慢浮現（照 #850）。
// 拿掉隱藏（opacity 改 1）或改成立即顯示（拿掉 1.2s transition）都要 FAIL。
describe('#906 小測驗注音默認隱藏', () => {
  const quiz = fs.readFileSync('src/screens/Quiz.tsx', 'utf8');
  const css = fs.readFileSync('src/screens/clay-r2-quiz.css', 'utf8');
  const ruby = fs.readFileSync('src/components/Ruby.tsx', 'utf8');
  const tileBoard = fs.readFileSync('src/components/TileBoard.tsx', 'utf8');
  const quizBank = fs.readFileSync('src/screens/QuizBank.tsx', 'utf8');

  it('默認隱藏、選錯淡入浮現', () => {
    expect(quiz).toContain('zhuyin-hidden');
    expect(quiz).toContain('zhuyin-revealed');
    expect(quiz).toContain('useState(false)');
    // 只有選錯才浮現
    expect(quiz).toMatch(/handleWrong[\s\S]{0,200}setZhuyinRevealed\(true\)/);
    expect(css).toContain('transition: opacity 1.2s ease');
    expect(css).toMatch(/\.quiz-sentence\.zhuyin-hidden \.ruby-zhuyin \{ opacity: 0; \}/);
    expect(css).toMatch(/\.quiz-sentence\.zhuyin-revealed \.ruby-zhuyin \{ opacity: 1; \}/);
  });

  it('換題與重玩重置隱藏', () => {
    // next() 與 retry() 各重置一次
    expect(quiz.match(/setZhuyinRevealed\(false\)/g)?.length).toBeGreaterThanOrEqual(2);
    expect(quiz).toMatch(/const next[\s\S]{0,200}setZhuyinRevealed\(false\)/);
    expect(quiz).toMatch(/const retry[\s\S]{0,400}setZhuyinRevealed\(false\)/);
  });

  it('隱藏時讀屏標籤不洩注音，且只在小測驗啟用', () => {
    expect(quiz).toContain('hideZhuyinLabel={!zhuyinRevealed}');
    expect(ruby).toContain('hideZhuyinLabel');
    expect(tileBoard).toContain('hideZhuyinLabel');
    // 題庫挑戰是純文字題幹/選項（注音是題目本身），不套隱藏
    expect(quizBank).not.toContain('zhuyin-hidden');
    // 隱藏規則只 scoped 在小測驗容器，不動共用 .ruby-zhuyin 全域顯示
    expect(css).not.toMatch(/^\.ruby-zhuyin \{ opacity: 0/m);
  });
});
