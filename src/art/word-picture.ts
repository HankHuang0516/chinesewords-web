/** 看板 #848：詞→圖對照表（word-pictures.json）。一詞一張、各課共用；
 * 沿用既有例句圖時值為該課圖 id，新生成時值為 word/<hash>。
 * 對照檔只由母卡負責人合併，其他批只交圖與對照列。
 * 全部補齊會有六千多筆，進拼詞頁才載，不放進開頁的程式。 */
export async function wordPictureArtId(word: string): Promise<string | undefined> {
  const pictures: Readonly<Record<string, string>> = (await import('./word-pictures.json')).default;
  return Object.prototype.hasOwnProperty.call(pictures, word) ? pictures[word] : undefined;
}

/** Only reuse an illustration if its subject is the word itself. A sentence
 * containing the word may depict a different object or action. */
const approvedSubjects: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  'k1-01': { 拍手: '女孩雙手拍一下' },
};

export function wordPictureSubject(lessonId: string, word: string, subjects: readonly string[]): string | undefined {
  const reviewed = approvedSubjects[lessonId]?.[word];
  return subjects.find(subject => subject === word)
    ?? (reviewed && subjects.includes(reviewed) ? reviewed : undefined);
}
