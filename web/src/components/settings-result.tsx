import { CircleCheckIcon, CircleXIcon, InfoIcon, TriangleAlertIcon, XIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import type { ToastKind, ToastResult } from '@/lib/feedback.ts';

const kinds = {
  success: { icon: CircleCheckIcon, color: 'text-green-400' },
  info: { icon: InfoIcon, color: 'text-blue-400' },
  warning: { icon: TriangleAlertIcon, color: 'text-yellow-400/80' },
  error: { icon: CircleXIcon, color: 'text-red-400' }
} satisfies Record<ToastKind, unknown>;

// How long a result that needs no action stays; a warning or failure stays until the next
// result, a change of page or the close button.
export const RESULT_SECONDS = 4;

// The result of an action in the Settings window, in flow under the page and its SaveBar.
export const SettingsResult = ({
  result,
  onDismiss
}: {
  result: ToastResult;
  onDismiss: () => void;
}) => {
  const { t } = useTranslation();
  const { icon: Icon, color } = kinds[result.kind];

  return (
    <div className="relative z-10 shrink-0 px-4 sm:px-6">
      <div
        role={result.kind === 'error' || result.kind === 'warning' ? 'alert' : 'status'}
        className="bg-settings-panel mx-auto flex w-full max-w-2xl items-start gap-3 border-t border-white/6 py-4 text-sm shadow-[0_-20px_20px_-20px_rgba(0,0,0,0.5)]"
      >
        <Icon size={18} className={`mt-px shrink-0 ${color}`} />
        <div className="min-w-0 flex-1">
          <div className={color}>{result.text}</div>
          {result.description && <div className="text-neutral-400">{result.description}</div>}
        </div>
        <button
          type="button"
          aria-label={t('common.close')}
          className="shrink-0 cursor-pointer rounded p-0.5 text-neutral-400 hover:text-neutral-200"
          onClick={onDismiss}
        >
          <XIcon size={16} />
        </button>
      </div>
    </div>
  );
};
