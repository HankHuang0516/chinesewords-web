import type { QuizItem } from '../data/types';

/**
 * 小測驗圖片的說明文字（朗讀軟體會念）。圖只在還沒答對時出現，說明裡的答案字一律換成「空格」：
 * 說明不一定照抄題目的句子，只換掉整句的話，「小狗慢慢走路」還是會把答案「走」念出來。
 * 答案剛好是「空」或「格」時，換成「某個字」，不然「空格」兩個字就露出答案。
 */
export function quizPictureText(item: Pick<QuizItem, 'art' | 'answer'>): string {
  return item.art.split(item.answer).join('空格'.includes(item.answer) ? '某個字' : '空格');
}
