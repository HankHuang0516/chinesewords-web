export function checkLesson(
  id: string,
  lesson: { chars?: { char: string; words?: { w: string }[] }[] },
  known: Set<string>,
): string[];
export function loadKnown(file?: string): Set<string>;
