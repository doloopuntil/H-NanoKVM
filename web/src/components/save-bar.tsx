import { useContext } from 'react';
import { Button } from 'antd';
import { createPortal } from 'react-dom';

import { PageFooterSlotContext } from '@/components/page-header-slot.ts';

type SaveBarProps = {
  statusText?: string;
  statusKind?: 'error' | 'warning' | 'success' | 'info' | '';
  label: string;
  loading?: boolean;
  disabled?: boolean;
  // without it the bar shows the status alone
  onSave?: () => void;
  // a second button that drops the changes; its label comes with it
  onDiscard?: () => void;
  discardLabel?: string;
};

const statusColors = {
  error: 'text-red-400',
  success: 'text-green-400',
  warning: 'text-yellow-400/80',
  info: 'text-neutral-400'
};

// The bar of a settings page that has changes to save. In the Settings dialog it sits under the
// scroll area (see PageFooterSlotContext), so the page ends above it with its usual padding;
// elsewhere it sticks to the bottom of its scroll area. It is as wide as the content, in the
// colour of the panel behind it (as the System header), with a hairline above it and a shadow-sm
// that pushes up from there. The shadow-sm has a negative spread so that it is as wide as the bar
// and fades out before its sides: the scroll area clips what goes beyond the content width, and a
// wider shadow-sm would end in a hard edge.
export const SaveBar = ({
  statusText,
  statusKind = 'warning',
  label,
  loading = false,
  disabled = false,
  onSave,
  onDiscard,
  discardLabel
}: SaveBarProps) => {
  const slot = useContext(PageFooterSlotContext);

  const bar = (
    <div
      className={`bg-settings-panel z-10 flex min-w-0 flex-wrap items-center justify-end gap-3 border-t border-white/6 py-4 shadow-[0_-20px_20px_-20px_rgba(0,0,0,0.5)] ${
        slot ? 'relative mx-auto w-full max-w-2xl' : 'sticky bottom-0'
      }`}
    >
      {statusText && (
        <span className={`min-w-0 text-sm ${statusColors[statusKind || 'warning']}`}>
          {statusText}
        </span>
      )}
      {onDiscard && (
        <Button disabled={loading} onClick={onDiscard}>
          {discardLabel}
        </Button>
      )}
      {onSave && (
        <Button type="primary" loading={loading} disabled={disabled} onClick={onSave}>
          {label}
        </Button>
      )}
    </div>
  );

  return slot ? createPortal(bar, slot) : bar;
};
