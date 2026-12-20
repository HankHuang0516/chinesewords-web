// QA 版模式（看板 #431：ㄅㄆㄇ，鏡像 #383 國小 qa-mode；網址加 ?qa=1 才是 QA 版）。
// QA 版與正式版共用同一份程式與部署，差別只有：
//   1. localStorage key 加 -qa 後綴，存檔與正式版完全隔離；
//   2. 注入 noindex,nofollow，title 加「（QA）」，畫面顯示 QA 版本徽章；
//   3. 跳關選單（看板 #145，QaJumpMenu）：課次／站點在 QA 存檔內可直達。
// 40 顆星福利社鎖（lesson-access.ts）在 QA 模式下行為與正式版完全相同
// （Hank #124 裁決不公開繞過），本檔不碰福利社鎖定邏輯。
// 另：?qa=1 同時抑制全部匿名事件（events.ts），E2E 流量不進統計。

/** 解析 query string 是否為 QA 模式（qa=1）。抽成純函式方便單元測試。 */
export function isQaSearch(search: string): boolean {
  try {
    return new URLSearchParams(search).get('qa') === '1';
  } catch {
    return false;
  }
}

export function isQaMode(): boolean {
  return typeof location !== 'undefined' && isQaSearch(location.search);
}

/**
 * localStorage key：正式模式回傳 base 原樣（與舊存檔逐字相同，不壞舊檔）；
 * QA 模式加 -qa 後綴，與正式存檔隔離。
 */
export function storageKey(base: string, qa: boolean = isQaMode()): string {
  return qa ? `${base}-qa` : base;
}

/**
 * QA 模式啟動時標記文件：noindex,nofollow 避免被搜尋引擎收錄，
 * title 加「（QA）」讓分頁看得出是 QA 版。正式模式什麼都不做。
 * 重複呼叫安全（不會重複注入 meta 或重複加尾綴）。
 */
export function applyQaDocumentMarks(doc: Document = document): void {
  if (!isQaMode()) return;
  if (!doc.querySelector('meta[name="robots"]')) {
    const meta = doc.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex,nofollow';
    doc.head.appendChild(meta);
  }
  if (!doc.title.endsWith('（QA）')) doc.title = `${doc.title}（QA）`;
}

export interface BuildInfo {
  /** BUILD.txt source 行最後的 commit hash（短碼），讀不到為 null */
  hash: string | null;
  /** BUILD.txt built 行的時間字串，讀不到為 null */
  builtAt: string | null;
}

/** 解析部署放的 BUILD.txt（source: … <hash> / built: <時間>），格式不符回 null 欄位。 */
export function parseBuildInfo(text: string): BuildInfo {
  const lines = text.split(/\r?\n/);
  const source = lines.find((l) => l.startsWith('source:'))?.trim();
  const hash = source?.match(/([0-9a-f]{7,40})\s*$/)?.[1] ?? null;
  const builtAt =
    lines
      .find((l) => l.startsWith('built:'))
      ?.match(/^built:\s+(.+?)\s*$/)?.[1] ?? null;
  return { hash, builtAt };
}
