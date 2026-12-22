// 看板 #203：全畫面互擋稽核的分類規則（純函式，可單元測試）。
// 原始 findings 由 scripts/audit-overlap.mjs 在瀏覽器量測，帶 victim/blocker
// 的 meta（是否在 modal/overlay 內、是否 transient pointer-events:none、
// 是否透明容器、是否被 overflow 裁切等）。這裡只決定「真擋點」或「豁免＋理由」。
//
// 豁免原則（不得放寬掩蓋真擋點）：
// - modal 遮罩：dialog 開啟時底層本來就不可操作，屬預期；dialog 內部互擋仍算真擋點。
// - 可消失 overlay（QA 選單/休息提醒/toast/QA pill）蓋住底層：只有在
//   點外消失＋不誤觸＋消失後底下可操作的互動檢查全部通過時才豁免
//   （overlayVerified）；檢查沒過或舊行為（點外不關、toast 擋鈕）一律算真擋點。
// - transient pointer-events:none（StarBurst/GestureGuide/捲軸/拖曳浮卡/
//   筆順錯誤提示）：不攔點擊，自動消失，豁免；但若 pointer-events 不是
//   none 就不豁免。
// - 透明容器幾何重疊：blocker 無背景/邊框/陰影、非互動元件、且該點沒有
//   img/svg 視覺子元素覆蓋時，文字實際可見，豁免。夥伴圖蓋標題這類
//   visualCover=true 不豁免。
// - 同一可消失 overlay 內部配對（全屏 backdrop 與其卡片按鈕幾何重疊）：
//   backdrop 本來就在卡片之後、點卡片外才消失，屬設計；同樣要互動檢查
//   通過才豁免。overlay 內部非 backdrop 的真互擋（中心被蓋）不豁免。
// - toast 文字被底層元素「蓋」：toast 是 pointer-events:none，
//   elementFromPoint 會穿透它回報底層元素，但 toast 視覺上在最上層、
//   文字可見，豁免（toast 蓋住別人且擋點擊的舊行為仍是真擋點）。
// - overflow 被 overflow:hidden 祖先裁切：畫面外部分不可見，豁免。
// 其餘（拼句提示蓋格子、字卡配對重疊、完成頁夥伴蓋標題、ui-showcase
// 溢出、測驗星星溢出、站點星星蓋鄰站等）一律真擋點，稽核失敗。

export function classifyFinding(finding, { overlayVerified = true } = {}) {
  const v = finding.victimMeta || {};
  const b = finding.blockerMeta || {};
  const kind = finding.kind;
  // overlayVerified 可為布林（全部）或逐 overlay 對照表：單一 overlay 的
  // 點外檢查失敗只取消該 overlay 的豁免，不連坐其他 overlay 把真擋點數
  // 灌水（CI 第三輪：1 項點外失敗連坐 2272 筆豁免變真擋點）。檢查本身
  // 失敗仍由稽核結束碼擋下，不放寬。
  const verifiedFor = name => (typeof overlayVerified === 'object' && overlayVerified !== null)
    ? overlayVerified[name] === true
    : overlayVerified;

  if (kind === 'overflowX-doc' || kind === 'overflowX-el') {
    if (v.clippedX) return { real: false, reason: 'overflow-clipped' };
    if (v.transient && v.peNone) return { real: false, reason: 'transient-pointer-events-none' };
    return { real: true, reason: 'overflow' };
  }

  // modal dialog 遮罩底層（預期）；dialog 內部互擋不豁免。
  if (b.inModal && !v.inModal) return { real: false, reason: 'modal-mask' };

  // 可消失 overlay 蓋住底層：互動檢查通過才豁免。
  if (b.overlay && v.overlay !== b.overlay) {
    return verifiedFor(b.overlay)
      ? { real: false, reason: `dismissible-overlay:${b.overlay}` }
      : { real: true, reason: `overlay-not-dismissible:${b.overlay}` };
  }
  if (kind === 'clickable-overlap-pair' && v.overlay && v.overlay !== b.overlay) {
    return verifiedFor(v.overlay)
      ? { real: false, reason: `dismissible-overlay:${v.overlay}` }
      : { real: true, reason: `overlay-not-dismissible:${v.overlay}` };
  }
  // 看板 #824：victim 在可消失 overlay 內（QA 跳關面板按鈕）、blocker 是
  // overlay 外的底層 decor 幾何重疊——面板畫在 decor 之上，decor 未蓋住
  // 面板內容。比照 overlay 蓋底層：點外消失檢查通過才豁免，否則真擋點。
  // 只限 decor 幾何重疊；click-center 等實際命中檢查不豁免。
  if ((kind === 'decor-over-clickable' || kind === 'decor-over-text')
    && v.overlay && v.overlay !== b.overlay) {
    return verifiedFor(v.overlay)
      ? { real: false, reason: `dismissible-overlay:${v.overlay}` }
      : { real: true, reason: `overlay-not-dismissible:${v.overlay}` };
  }
  // 同一 overlay 內部配對：全屏 backdrop 與卡片按鈕的幾何重疊屬設計；
  // backdrop 中心被選單本身蓋住、選單捲動區外項目中心落在 backdrop 上
  // （項目靠選單內捲動到達）同屬設計。非 backdrop 的內部真互擋不豁免。
  if (v.overlay && v.overlay === b.overlay && (v.backdrop || b.backdrop)) {
    return verifiedFor(v.overlay)
      ? { real: false, reason: `dismissible-overlay-internal:${v.overlay}` }
      : { real: true, reason: `overlay-not-dismissible:${v.overlay}` };
  }
  // toast pointer-events:none：elementFromPoint 穿透它，文字實際在最上層可見。
  if ((kind === 'text-covered' || kind === 'decor-over-text') && v.overlay === 'toast' && v.peNone) {
    return { real: false, reason: 'transient-pointer-events-none' };
  }
  // victim 是 pointer-events:none 且繪製順序在 blocker 之上（如拼句提示
  // pill z-index:2 蓋在練習圖上）：elementFromPoint 穿透它回報底下元素，
  // 但文字實際可見。aboveBlocker 由量測端依 position/z-index/DOM 順序判定；
  // 沒有此證據（舊資料）不豁免。
  if ((kind === 'text-covered' || kind === 'decor-over-text') && v.peNone && v.aboveBlocker) {
    return { real: false, reason: 'pointer-events-none-on-top' };
  }

  // transient 且真的不攔點擊。
  if (b.transient && b.peNone) return { real: false, reason: 'transient-pointer-events-none' };
  if (kind === 'clickable-overlap-pair' && v.transient && v.peNone) {
    return { real: false, reason: 'transient-pointer-events-none' };
  }

  // 透明容器幾何重疊、文字可見。
  if (kind === 'text-covered' && b.transparent && !b.visualCover && !b.interactive) {
    return { real: false, reason: 'transparent-container-text-visible' };
  }

  return { real: true, reason: 'blocking' };
}

export function classifyFindings(findings, options) {
  const real = [];
  const exemptByReason = {};
  for (const f of findings) {
    const c = classifyFinding(f, options);
    if (c.real) real.push({ ...f, reason: c.reason });
    else exemptByReason[c.reason] = (exemptByReason[c.reason] || 0) + 1;
  }
  return { real, exemptByReason, exempt: findings.length - real.length };
}
