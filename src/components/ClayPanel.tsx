import type { ReactNode } from 'react';
import { Panel } from '../ui/components';
import './clay-panel.css';

export function ClayPanel({ titleId, testId, children }: {
  titleId: string;
  testId: string;
  children: ReactNode;
}) {
  // 看板 #157：彈窗面板改用共用 Panel（data-ui="panel"），clay-panel 只管位置/黏土框。
  return <Panel className="clay-panel" aria-labelledby={titleId} data-testid={testId}>{children}</Panel>;
}
