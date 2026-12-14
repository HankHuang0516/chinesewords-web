/** 原創蠟筆圖示只換外觀，讀屏仍由外層的分數、愛心數量及按鈕名稱說明。 */
export function ArtHeart({ lost = false }: { lost?: boolean }) {
  return (
    <svg className="art-mark art-heart" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path className="art-mark-fill" d="M16 27C13.5 24.9 4.5 19.1 3 13.3C1.2 6.2 10.7 3.1 15.8 9.2C20.1 2.8 30.8 5.4 29.2 13.6C28.3 19.1 20.2 25 16 27Z"/>
      {lost ? <path className="art-heart-crack" d="m16.9 9.2-3.8 6 5 2.7-2.8 6.9"/> :
        <path className="art-mark-shine" d="M6.6 12.1c-.4-2.5 1.1-4 3.7-3.6m9 11.2 3.8-3.1m-1.1 1.3 2-1.5"/>}
    </svg>
  );
}

export function ArtStar({ empty = false }: { empty?: boolean }) {
  return (
    <svg className={`art-mark art-star${empty ? ' art-star-empty' : ''}`} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <path className="art-mark-fill" d="M16.1 2.5 20.2 11l9 1.4-6.6 6.6 1.5 9.3-8.2-4.4-8.1 4.2 1.7-9.1-6.8-6.7 9.3-1.5z"/>
      {!empty && <path className="art-mark-shine" d="m9.4 13.9 4.2-.9 2.4-4.7m1.6 13.4 2.9 1.6m-2.8-3.2 3.1 1.9"/>}
    </svg>
  );
}

export function ArtStars({ count, total = count }: { count: number; total?: number }) {
  return (
    <span className="art-stars" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => <ArtStar empty={i >= count} key={i} />)}
    </span>
  );
}
