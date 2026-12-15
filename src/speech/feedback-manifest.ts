/** Files from the Taiwan Mandarin voice pack live in public/audio/feedback/. */
export const feedbackLines = {
  wrong: ['再試一次', '加油', '差一點', '沒關係，再想想看', '再聽一次看看', '快對了'],
  correct: ['答對了', '好棒', '太厲害了', '你好會喔', '完全正確', '就是這樣'],
  complete: ['過關了', '又學會了', '繼續加油', '你完成挑戰了', '今天又進步了'],
} as const;

export type FeedbackKind = keyof typeof feedbackLines;

export function createFeedbackRotation() {
  const offsets: Record<FeedbackKind, number> = { wrong: 0, correct: 0, complete: 0 };
  return (kind: FeedbackKind) => {
    const lines = feedbackLines[kind];
    const index = offsets[kind];
    offsets[kind] = (index + 1) % lines.length;
    return { text: lines[index], file: `${kind}-${String(index + 1).padStart(2, '0')}.mp3` };
  };
}
