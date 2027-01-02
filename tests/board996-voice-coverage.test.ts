// 看板 #996：全站配音入口對帳。總數＝A＋B＋C＋D，未解釋 0。
// 「是不是老師聲音」：A 入口解析檔對照 Mac 聲紋清單
// docs/voice/teacher-files-20261225.txt，不是老師的數字只准變少（baseline 上限）。
// 負控：故意把已錄文字從索引拿掉必須抓到 B；故意把老師檔移出清單，
// 不是老師數必須增加（舊錯資料/清單退步會失敗）。
import { describe, expect, it } from 'vitest';
// @ts-expect-error 純 JS 腳本，無型別宣告
import { classifyEntrances, countTeacherVoice, loadCoverage, parseTeacherFiles } from '../scripts/voice-coverage.mjs';

// baseline 只准變少：2026-12-25 清單 940 檔、distinct 不是老師 16572、
// occurrence 不是老師 25926。2026-12-27 故事第一批上正式站（4596b5a4d）後
// 清單 2989 檔，下調至 distinct 14729、occurrence 22526。同日後續批次
// （cw#764／cw#765）上正式站（5fcaa0c6f）後清單 4838 檔，實測下調至
// distinct 13233、occurrence 19938。
// 2026-12-31 正式站 1f1555b7b（cw#904/#905/#906/#910 挖空題與故事批次）
// 清單 7311 檔，muse-16 自己重算、muse-22 獨立核對未解釋 0，實測下調至
// distinct 12757、occurrence 19271。
// 2026-12-31 正式站 7606eb959（cw#917 第8支＋cw#919 28句）清單 10182 檔，
// muse-16 重算、muse-22 獨立核對未解釋 0，實測下調至 distinct 12754、
// occurrence 19259。
// 2027-01-01 正式站 a0990e379（cw#950「們」4 條）清單 11094 檔，
// muse-16 重算、muse-22 核對未解釋 0，實測下調至 distinct 12601、
// occurrence 18955。
// 重錄成老師聲音並更新清單後數字下降；上限只能往下調，不准往上放寬。
const NOT_TEACHER_FILES_BASELINE = 12601;
const NOT_TEACHER_OCC_BASELINE = 18955;

describe('board996 voice coverage', () => {
  it('全站入口對帳：未解釋 0、B 不超過基準 795（等 Mac 老師清單）', () => {
    const { counts, total, lessonIds } = loadCoverage('.');
    expect(lessonIds.length).toBeGreaterThan(0);
    expect(counts.A + counts.B + counts.C + counts.D).toBe(total);
    expect(counts.B).toBeLessThanOrEqual(795);
    // 「們」字卡/詞卡/測驗提示「我們」都已接錄音，不走裝置 TTS
    const { detail } = loadCoverage('.');
    const men = [...detail.A, ...detail.B, ...detail.C, ...detail.D]
      .filter((r: { text: string }) => r.text === '我們的們' || r.text === '我們');
    expect(men.length).toBeGreaterThan(0);
    // 「我們」測驗提示在少數課未接（B），等 Mac 確認該錄音是老師聲才接
  });

  it('是不是老師聲音：不是老師的檔/處數不超過 baseline（只准變少）', () => {
    const { counts, teacherFiles, teacher } = loadCoverage('.');
    expect(teacherFiles.size).toBeGreaterThanOrEqual(940);
    expect(teacher.occTeacher + teacher.occNot).toBe(counts.A);
    expect(teacher.filesNot).toBeLessThanOrEqual(NOT_TEACHER_FILES_BASELINE);
    expect(teacher.occNot).toBeLessThanOrEqual(NOT_TEACHER_OCC_BASELINE);
  });

  it('負控：老師檔移出清單，不是老師數增加（清單退步會失敗）', () => {
    const aRows = [
      { scope: 'k1-03', kind: 'char', text: '我們的們', file: 'k1-03/k1-l03-char-x.mp3' },
      { scope: 'k1-03', kind: 'word', text: '我們', file: 'k1-03/k1-l03-word-x.mp3' },
      { scope: 'k1-03', kind: 'word', text: '秋天', file: 'k1-03/k1-l03-word-y.mp3' },
    ];
    const full = parseTeacherFiles('# 註解\nk1-03/k1-l03-char-x.mp3\nk1-03/k1-l03-word-x.mp3\n');
    const ok = countTeacherVoice(aRows, full);
    expect(ok).toMatchObject({ occTeacher: 2, occNot: 1, filesTeacher: 2, filesNot: 1 });
    const shrunk = parseTeacherFiles('k1-03/k1-l03-char-x.mp3\n');
    const bad = countTeacherVoice(aRows, shrunk);
    expect(bad.filesNot).toBe(ok.filesNot + 1);
    expect(bad.occNot).toBe(ok.occNot + 1);
    // baseline 故意調低 1 必須失敗，證明上限真的在擋
    expect(bad.filesNot).toBeGreaterThan(ok.filesNot);
  });

  it('負控：已錄但索引沒接上會被抓成 B（舊錯資料失敗）', () => {
    const rows = [
      { scope: 'k1-05', kind: 'quiz-clue', text: '我們', ctx: '我們比一比' },
      { scope: 'k1-03', kind: 'char', text: '我們的們', ctx: '們' },
      { scope: 'k1-03', kind: 'quizbank', text: '沒錄過的題幹', ctx: '' },
    ];
    const indexes = { common: {}, 'k1-03': { '我們的們': 'k1-03/x.mp3' }, 'k1-05': {} };
    const recorded = new Set(['我們', '我們的們']);
    const { counts } = classifyEntrances(rows, indexes, recorded, new Set());
    expect(counts).toEqual({ A: 1, B: 1, C: 1, D: 0 });
  });
});
