import { describe, expect, it } from 'vitest';
import { isEncodedRecording } from '../src/speech/say';

describe('isEncodedRecording', () => {
  it('認得帶版本參數的 base64 錄音網址', () => {
    expect(isEncodedRecording('/AiHankApps/chinesewords/b/abc/voice/common/frag/frag-0189.mp3.b64?v=frag-666986418f')).toBe(true);
    expect(isEncodedRecording('voice/common/frag/frag-0001.mp3.b64')).toBe(true);
    expect(isEncodedRecording('voice/x.mp3.b64#t=1')).toBe(true);
  });
  it('一般 mp3 不解碼', () => {
    expect(isEncodedRecording('voice/common/common-prompt-01.mp3?v=frag-666986418f')).toBe(false);
    expect(isEncodedRecording('voice/x.mp3.b64.bak')).toBe(false);
  });
});
