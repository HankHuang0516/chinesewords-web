import { forwardRef, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';

/* 共用元件（docs/UI-SPEC.md 第 2 節）：全部帶 data-ui，同類同大。
   頁面只能管位置，不能改大小、圓角、顏色。 */

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode };

export function IconButton({ children, className, ...rest }: BtnProps) {
  return (
    <button type="button" {...rest} data-ui="icon-btn" className={`ui-icon-btn${className ? ` ${className}` : ''}`}>
      {children}
    </button>
  );
}

export function PrimaryButton({ children, className, ...rest }: BtnProps) {
  return (
    <button type="button" {...rest} data-ui="primary-btn" className={`ui-primary-btn${className ? ` ${className}` : ''}`}>
      {children}
    </button>
  );
}

export function SecondaryButton({ children, className, ...rest }: BtnProps) {
  return (
    <button type="button" {...rest} data-ui="secondary-btn" className={`ui-secondary-btn${className ? ` ${className}` : ''}`}>
      {children}
    </button>
  );
}

export function Chip({ children, className, ...rest }: BtnProps) {
  return (
    <button type="button" {...rest} data-ui="chip" className={`ui-chip${className ? ` ${className}` : ''}`}>
      {children}
    </button>
  );
}

type BoxProps = HTMLAttributes<HTMLDivElement> & { children: ReactNode };

export function Card({ children, className, ...rest }: BoxProps) {
  return (
    <div {...rest} data-ui="card" className={`ui-card${className ? ` ${className}` : ''}`}>
      {children}
    </div>
  );
}

export const Panel = forwardRef<HTMLDivElement, BoxProps>(function Panel({ children, className, ...rest }, ref) {
  return (
    <div ref={ref} {...rest} data-ui="panel" className={`ui-panel${className ? ` ${className}` : ''}`}>
      {children}
    </div>
  );
});

export type ChoiceState = 'idle' | 'selected' | 'ok' | 'warn' | 'bad' | 'locked';

export function Choice({ children, className, state = 'idle', ...rest }: BtnProps & { state?: ChoiceState }) {
  return (
    <button
      type="button"
      {...rest}
      data-ui="choice"
      data-state={state}
      aria-pressed={state === 'selected' || undefined}
      className={`ui-choice${className ? ` ${className}` : ''}`}
    >
      {children}
    </button>
  );
}
