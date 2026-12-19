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
