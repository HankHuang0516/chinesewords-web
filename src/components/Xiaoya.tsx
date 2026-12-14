import './xiaoya.css';

/** 小芽只負責插畫，不自己新增狀態，也不代替畫面上的提示文字。 */
export const XIAOYA_EXPRESSIONS = ['happy', 'encourage', 'correct', 'comfort', 'sleep'] as const;
export type XiaoyaExpression = (typeof XIAOYA_EXPRESSIONS)[number];

export function Xiaoya({ expression }: { expression: XiaoyaExpression }) {
  return (
    <img
      className="xiaoya"
      data-xiaoya={expression}
      src={`${import.meta.env.BASE_URL}art/common/xiaoya-${expression}.webp`}
      width="96"
      height="96"
      alt=""
      aria-hidden="true"
      decoding="async"
    />
  );
}
