// 看板 #1057：「上課的課」念成「上闊的闊」——錄音本身念錯，
// manifest 文字/注音正確、對應沒指錯。守衛擋同類對應型錯誤再發生，
// 已知錯音登記等老師重錄；負控放進錯對應必須抓到。
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @ts-expect-error 純 JS 腳本，無型別宣告
import { voiceMappingProblems } from '../scripts/voice-mapping-guard.mjs';
// @ts-expect-error 純 JS 腳本，無型別宣告
import { loadVoiceManifest } from '../scripts/voice-manifest.mjs';

describe('board1057 voice mapping guard', () => {
  it('全量 manifest 對應檢查未解釋 0、已知錯音登記對得上', () => {
    const { entries } = loadVoiceManifest('.');
    const knownWrong = JSON.parse(readFileSync('docs/voice/known-wrong-recordings.json', 'utf8')).items;
    expect(knownWrong.map((w: { id: string }) => w.id)).toEqual(['k1-l04-char-03']);
    expect(voiceMappingProblems(entries, { knownWrong })).toEqual([]);
  });

  it('負控：同音檔對到不同注音（課的檔指到闊）會被抓到', () => {
    const entries = [
      { id: 'a-char-01', kind: 'char', text: '課，上課的課', zhuyin: 'ㄎㄜˋ， ㄕㄤˋ ㄎㄜˋ ˙ㄉㄜ ㄎㄜˋ', file: 'public/voice/a/a-char-01.mp3' },
      { id: 'b-char-01', kind: 'char', text: '闊，寬闊的闊', zhuyin: 'ㄎㄨㄛˋ， ㄎㄨㄢ ㄎㄨㄛˋ ˙ㄉㄜ ㄎㄨㄛˋ', file: 'public/voice/b/b-char-01.mp3' },
    ];
    const hashes = new Map(entries.map((e) => [e.file, 'same-hash']));
    const problems = voiceMappingProblems(entries, { hashes });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('同音檔對到不同注音');
    // 還原：不同音檔內容就通過；同音字（盛/聖）共用音檔也通過
    const fixed = new Map([[entries[0].file, 'h1'], [entries[1].file, 'h2']]);
    expect(voiceMappingProblems(entries, { hashes: fixed })).toEqual([]);
    const homophones = [
      { id: 'c-done-01', kind: 'char_done', text: '「盛」學完了！', zhuyin: '「ㄕㄥˋ」 ㄒㄩㄝˊ ㄨㄢˊ ˙ㄌㄜ！', file: 'public/voice/c/c-done-01.mp3' },
      { id: 'd-done-01', kind: 'char_done', text: '「聖」學完了！', zhuyin: '「ㄕㄥˋ」 ㄒㄩㄝˊ ㄨㄢˊ ˙ㄌㄜ！', file: 'public/voice/d/d-done-01.mp3' },
    ];
    expect(voiceMappingProblems(homophones, { hashes: new Map(homophones.map((e) => [e.file, 'same'])) })).toEqual([]);
  });

  it('負控：生字頭尾不一致、已知錯音登記對不上會被抓到', () => {
    const bad = [{ id: 'x-char-01', kind: 'char', text: '課，上闊的闊', zhuyin: 'ㄎㄜˋ', file: 'public/voice/x/x-char-01.mp3' }];
    expect(voiceMappingProblems(bad)).toHaveLength(1);
    const entries = [{ id: 'k1-l04-char-03', kind: 'char', text: '課，上課的課', zhuyin: 'ㄎㄜˋ', file: 'public/voice/k1-04/other.mp3' }];
    const knownWrong = [{ id: 'k1-l04-char-03', text: '課，上課的課', file: 'public/voice/k1-04/k1-l04-char-03.mp3' }];
    expect(voiceMappingProblems(entries, { knownWrong })).toHaveLength(1);
    expect(voiceMappingProblems([], { knownWrong })).toHaveLength(1);
  });
});
