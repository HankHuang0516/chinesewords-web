import { Art, isArtBundled, lessonArtId } from '../art/Art';
import { wordPictureArtId, wordPictureSubject } from '../art/word-picture';
import type { Lesson } from '../data/types';
import './word-counting-art.css';

const digits = '一二三四五六七八九';
function smallNumber(word: string): number | null {
  if (!/^(?:[一二三四五六七八九]|[一二三四五六七八九]?十[一二三四五六七八九]?)$/.test(word)) return null;
  const digit = (name: string) => digits.indexOf(name) + 1;
  if (!word.includes('十')) return digit(word);
  const [tens, units] = word.split('十');
  return (tens ? digit(tens) : 1) * 10 + (units ? digit(units) : 0);
}

/** Reuse the approved clay star as a counting counter; groups of ten differ visually from loose ones. */
export function WordCountingArt({ word, lesson }: { word: string; lesson: Lesson }) {
  const count = smallNumber(word);
  if (!count || count > 39) {
    const subjects = [
      ...lesson.chars.flatMap(char => char.sentences.map(sentence => sentence.art)),
      ...lesson.quizzes.flatMap(quiz => quiz.items.map(item => item.art)),
    ];
    const mapped = wordPictureArtId(word);
    if (mapped && isArtBundled(mapped)) {
      return <Art id={mapped} decorative className="practice-lesson-art" />;
    }
    const subject = wordPictureSubject(lesson.id, word, subjects);
    const id = subject && lessonArtId(lesson.id, subject);
    return <Art id={id && isArtBundled(id) ? id : `${lesson.id}/cover`} decorative className="practice-lesson-art" />;
  }

  return <div className="practice-lesson-art practice-counting-art" role="img" aria-label={`計數圖，共 ${count} 顆星星`}>
    {Array.from({ length: Math.ceil(count / 10) }, (_, group) => {
      const n = Math.min(10, count - 10 * group);
      return <span key={group} className={`practice-counting-group${n === 10 ? ' practice-counting-ten' : ''}`} aria-hidden>
        {Array.from({ length: n }, (_, i) => <Art key={i} id="ui/star" decorative />)}
      </span>;
    })}
  </div>;
}
