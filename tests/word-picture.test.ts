import { describe, expect, it } from 'vitest';
import { wordPictureSubject } from '../src/art/word-picture';

describe('拼詞插圖', () => {
  it('不用別課的拍手圖替代「一個」', () => {
    expect(wordPictureSubject('k1-00', '一個', ['兩個小朋友拍手', '一個小朋友拍手'])).toBeUndefined();
  });
  it('只用精確主題或審核過的教材圖', () => {
    expect(wordPictureSubject('k1-01', '拍手', ['女孩雙手拍一下'])).toBe('女孩雙手拍一下');
    expect(wordPictureSubject('k1-00', '拍手', ['女孩雙手拍一下'])).toBeUndefined();
    expect(wordPictureSubject('k1-02', '書包', ['書包'])).toBe('書包');
  });
});
