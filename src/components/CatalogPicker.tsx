import {
  PUBLISHERS,
  PUBLISHER_NAMES,
  SEMESTER_NAMES,
  filterBooks,
  type BookRef,
  type Publisher,
  type Semester,
} from '../data/catalog';
import { Art } from '../art/Art';

/**
 * 看板 #209 版本選擇 UI 骨架：出版社 × 年級 × 學期 ＋ 搜尋。
 * 沿用首頁既有 version-chip／grade-card／chip-btn 品牌元件與觸控尺寸，
 * 不另造風格、不加 emoji 圖示。尚無 live／live-legacy 冊的出版社顯示鎖頭，
 * 不可選；接線點見 docs/expansion/ARCHITECTURE.md（首頁 footer 版本列）。
 */
export interface CatalogSelection {
  publisher: Publisher;
  grade: number;
  semester: Semester;
  query: string;
}

export function CatalogPicker({
  books,
  value,
  onChange,
}: {
  books: BookRef[];
  value: CatalogSelection;
  onChange: (next: CatalogSelection) => void;
}) {
  const openPublishers = new Set(
    books.filter((b) => b.status === 'live' || b.status === 'live-legacy').map((b) => b.publisher),
  );
  const visible = filterBooks(books, value);
  return (
    <div className="catalog-picker">
      <div className="version-row" role="group" aria-label="選版本">
        {PUBLISHERS.map((publisher) => {
          const open = openPublishers.has(publisher);
          return (
            <button
              key={publisher}
              type="button"
              className={`version-chip${open ? ' version-open' : ' version-locked'}`}
              data-testid="catalog-publisher"
              data-publisher={publisher}
              data-open={String(open)}
              disabled={!open}
              aria-pressed={value.publisher === publisher}
              aria-label={open ? `${PUBLISHER_NAMES[publisher]}版` : `${PUBLISHER_NAMES[publisher]}版，即將推出`}
              onClick={() => onChange({ ...value, publisher })}
            >
              {PUBLISHER_NAMES[publisher]}版
              {!open && <> <Art id="ui/lock" alt="鎖頭" decorative /></>}
            </button>
          );
        })}
      </div>
      <div className="grade-row" role="group" aria-label="選年級">
        {[1, 2, 3, 4, 5, 6].map((grade) => (
          <button
            key={grade}
            type="button"
            className="grade-card"
            data-testid="catalog-grade"
            data-grade={grade}
            aria-pressed={value.grade === grade}
            aria-label={`${grade}年級`}
            onClick={() => onChange({ ...value, grade })}
          >
            <span className="grade-name">{grade}年級</span>
          </button>
        ))}
      </div>
      <div className="version-row" role="group" aria-label="選學期">
        {(['a', 'b'] as Semester[]).map((semester) => (
          <button
            key={semester}
            type="button"
            className="version-chip version-open"
            data-testid="catalog-semester"
            data-semester={semester}
            aria-pressed={value.semester === semester}
            onClick={() => onChange({ ...value, semester })}
          >
            {SEMESTER_NAMES[semester]}
          </button>
        ))}
      </div>
      <label>
        搜尋課程
        <input
          type="search"
          data-testid="catalog-search"
          value={value.query}
          onChange={(e) => onChange({ ...value, query: e.target.value })}
          placeholder="輸入出版社、年級或課名"
        />
      </label>
      <p role="status">符合的冊：{visible.length}</p>
    </div>
  );
}
