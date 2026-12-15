import type { ReactNode } from 'react';
import './clay-panel.css';

export function ClayPanel({ titleId, testId, children }: {
  titleId: string;
  testId: string;
  children: ReactNode;
}) {
  return <section className="clay-panel" aria-labelledby={titleId} data-testid={testId}>{children}</section>;
}
