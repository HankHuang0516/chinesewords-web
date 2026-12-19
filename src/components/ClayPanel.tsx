import { useRef, type ReactNode } from 'react';
import { Panel } from '../ui/components';
import { useDismissOutside } from './dismiss-outside';
import './clay-panel.css';

export function ClayPanel({ titleId, testId, children, onDismissOutside }: {
  titleId: string;
  testId: string;
  children: ReactNode;
  /** 看板 #203：非強制面板（鎖定/心用完）點面板外取消/返回，不誤觸底下。
   *  modal dialog 內的面板不傳（dialog 自己處理 backdrop）。 */
  onDismissOutside?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useDismissOutside(Boolean(onDismissOutside), ref, () => onDismissOutside?.());
  // 看板 #157：彈窗面板改用共用 Panel（data-ui="panel"），clay-panel 只管位置/黏土框。
  return <Panel className="clay-panel" ref={ref} aria-labelledby={titleId} data-testid={testId}>{children}</Panel>;
}
