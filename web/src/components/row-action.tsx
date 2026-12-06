import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Tooltip } from 'antd';
import clsx from 'clsx';

type RowActionProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  children: ReactNode;
};

// An icon button on the row of a list: a 24px hit area, a 16px icon, a tooltip and a label for
// screen readers. It passes its other props on, so that a Popconfirm can wrap it.
export const RowAction = forwardRef<HTMLButtonElement, RowActionProps>(
  ({ label, className, children, ...props }, ref) => (
    <Tooltip title={label} mouseEnterDelay={0.6}>
      <button
        ref={ref}
        type="button"
        aria-label={label}
        className={clsx(
          'flex size-6 cursor-pointer items-center justify-center rounded-sm hover:bg-neutral-700/80 disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        {...props}
      >
        {children}
      </button>
    </Tooltip>
  )
);
RowAction.displayName = 'RowAction';
