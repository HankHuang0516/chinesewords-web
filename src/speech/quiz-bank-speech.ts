// 題庫挑戰「點我聽」要念的那一句。畫面、缺錄音盤查、內容檢查、錄音清單都用這一支，文字才會一樣。
// 不引用別的檔案，錄音的人可以直接用 node 呼叫（例子在 tests/quiz-bank-speech.test.ts）。

/** 挖空題的錄音在語音清單裡用這個字代表空格（「這是你□手」）：老師念整句，空格的地方是一聲「叮」。 */
export const BLANK_MARK = '□';

/**
 * 1. 選注音的題目（型別是「注音選擇」）：被問的那個字整句都換成 □。照原句念就等於把答案念出來。
 * 2. 空格「＿」換成 □，連續幾個算一個；原本就寫 □ 的照舊。
 * 3. 其他一字不改：括號裡的說明照念；聽寫、聽音選字本來就要念出讀音，不換。
 */
export function quizBankSpeech(item: { type: string; stem: string; target?: string }): string {
  const text = item.stem.replace(/＿+/gu, BLANK_MARK);
  return item.type === '注音選擇' && item.target ? text.split(item.target).join(BLANK_MARK) : text;
}
