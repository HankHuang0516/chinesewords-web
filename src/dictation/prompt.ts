// 白紙默寫語音提示（看板 #113）：至少 2 種同人隨機版本。
// 兩版前綴音檔是老師模型錄的（12/25 重錄，看板 #999）（public/voice/dictation/prompt-0N.mp3.b64，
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
