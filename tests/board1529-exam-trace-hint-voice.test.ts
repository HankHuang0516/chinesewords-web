import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

// 看板卡 1529（Hank 777）：總複習先描寫
// 1. 寫錯要像正常描寫一樣顯示紅色筆順閃爍提示（traceOnly 不可關掉）
// 2. 每字每遍進場要像考試一樣念該字與字詞（data.say＋該課 voiceScope），
//    並有看得到的重聽鈕；返回停音不串到下一畫面。
const flow = readFileSync('src/screens/CharFlow.tsx', 'utf8');
const exam = readFileSync('src/screens/ExamReview.tsx', 'utf8');
const say = readFileSync('src/speech/say.ts', 'utf8');

describe('board1529 先描寫寫錯提示', () => {
  it('錯誤提示條件不因 traceOnly 關掉', () => {
    expect(flow).not.toContain("!traceOnly && phase === 'quiz' && mistake");
    expect(flow).toContain("phase === 'quiz' && mistake && surfaceSize > 0");
    expect(flow).toContain('className="stroke-mistake-hint"');
  });
});

describe('board1529 先描寫進場念字', () => {
  it('CharStroke traceOnly 進場念 data.say 並帶 voiceScope', () => {
    expect(flow).toContain('voiceScope?: string');
    expect(flow).toMatch(/if \(!traceOnly\) return;\s*sayDictationChar\(data\.say, voiceScope\);/);
  });

  it('先描寫有看得到的重聽鈕，念同一句', () => {
    expect(flow).toContain('data-testid="btn-trace-say"');
    expect(flow).toMatch(/btn-trace-say[\s\S]{0,200}sayDictationChar\(data\.say, voiceScope\)/);
  });

  it('ExamReview 先描寫傳該字所屬課 voiceScope，返回先停音', () => {
    expect(exam).toMatch(/traceOnly[\s\S]{0,120}voiceScope=\{session\?\.records\[char\]\?\.lessonId\}/);
    expect(exam).toMatch(/btn-exam-trace-back[\s\S]{0,160}stopSaying\(\)/);
  });

  it('關聲音不硬播：sayDictationChar 沿用現有 voice 設定 guard', () => {
    expect(say).toMatch(/export function sayDictationChar\(charSay: string, scope\?: string\): void \{\s*if \(!currentSettings\(\)\.voice\) return;/);
  });
});
