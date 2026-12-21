import { useEffect, useState } from 'react';
import { isQaMode, parseBuildInfo, type BuildInfo } from '../support/qa-mode';

/**
 * QA 版版本徽章（看板 #90）：僅 ?qa=1 顯示，頁首 in-flow 小徽章（看板 #639，不再固定左下遮卡字），
 * 顯示 BUILD.txt 的 hash 與 built 時間，讓驗收者看得出是哪一版。
 * pointer-events: none，不擋任何按鈕；讀不到 BUILD.txt 顯示「版本未知」不報錯。
 * 正式模式回傳 null，畫面與現在完全相同。
 */
export function QaBadge() {
  const [info, setInfo] = useState<BuildInfo | null>(null);

  useEffect(() => {
    if (!isQaMode()) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    // BUILD.txt 放在 index.html 旁（與 About 頁相同讀法），no-store 拿最新版號。
    fetch(`${import.meta.env.BASE_URL}BUILD.txt`, { cache: 'no-store', signal: controller.signal })
      .then((response) => (response.ok ? response.text() : ''))
      .then((text) => {
        if (!controller.signal.aborted) setInfo(parseBuildInfo(text));
      })
      .catch(() => {
        if (!controller.signal.aborted) setInfo({ hash: null, builtAt: null });
      })
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  if (!isQaMode()) return null;

  const label =
    info?.hash || info?.builtAt
      ? `QA ${info.hash ?? ''}${info.builtAt ? ` · ${info.builtAt}` : ''}`.trim()
      : 'QA（版本未知）';

  return (
    <div
      data-testid="qa-badge"
      aria-hidden="true"
      style={{
        position: 'relative',
        display: 'inline-block',
        verticalAlign: 'top',
        margin: '14px 8px 8px 0',
        zIndex: 9999,
        pointerEvents: 'none',
        maxWidth: 'calc(100vw - 120px)',
        boxSizing: 'border-box',
        padding: '2px 8px',
        borderRadius: 8,
        background: 'rgba(0, 0, 0, 0.65)',
        color: '#fff',
        fontSize: 11,
        lineHeight: 1.5,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
      }}
    >
      {label}
    </div>
  );
}
