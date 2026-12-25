// 白紙默寫語音提示（看板 #113）：至少 2 種同人隨機版本。
// 兩版前綴音檔由同一個合成聲音生成（public/voice/dictation/prompt-0N.mp3.b64，
// 照陪伴音檔慣例存單行 base64，播放時解碼），後接該字既有讀音（data.say，
// 破音字照該課讀音）。畫面不顯示答案字，只有重聽按鈕。
export const dictationPromptVariants = [
  { text: '在白紙上寫寫看', file: 'voice/dictation/prompt-01.mp3.b64' },
  { text: '想一想，慢慢寫寫看', file: 'voice/dictation/prompt-02.mp3.b64' },
] as const;

let lastVariant = -1;

/** 隨機挑一版，盡量不與上次同一版（重現默寫也適用）。 */
export function pickDictationPromptVariant(random: () => number = Math.random): number {
  const n = dictationPromptVariants.length;
  let next = Math.floor(random() * n) % n;
  if (n > 1 && next === lastVariant) next = (next + 1) % n;
  lastVariant = next;
  return next;
}

/** 測試用：重置上次版本記憶。 */
export function resetDictationPromptVariant(): void {
  lastVariant = -1;
}

/**
 * 總複習語音（#999 Hank 2026-12-25，老師錄音）：
 * 第 1 輪第 1 題「在白紙上寫寫看」整輪只說一次，第 2 題起「下一題」；
 * 第 2 輪起每輪開頭「再來練習剛剛可以寫得更好的部分」，之後「下一題」。
 * 一般白紙默寫（不是總複習）照舊隨機挑版。
 */
export function examDictationPrompt(round: number, cursor: number): { text: string; file: string } {
  if (cursor > 0) return { text: '下一題', file: 'voice/dictation/prompt-next.mp3.b64' };
  if (round > 1) {
    return { text: '再來練習剛剛可以寫得更好的部分', file: 'voice/dictation/prompt-round2.mp3.b64' };
  }
  return dictationPromptVariants[0];
}
