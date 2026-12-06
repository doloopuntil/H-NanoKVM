import { useState, type ReactNode } from 'react';
import { Modal } from 'antd';
import { CircleQuestionMarkIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { DialogAction } from '@/components/dialog-parts.tsx';

type LabelHelpProps = {
  text: string;
  children: ReactNode;
};

// A label with a help icon that opens a dialog, for an explanation too long for a tooltip: it
// has several parts, or it has to work on a touch screen, where there is no hover.
export const LabelHelp = ({ text, children }: LabelHelpProps) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <>
      <span className="inline-flex items-center gap-1.5">
        {text}
        <button
          type="button"
          aria-label={t('common.help')}
          className="flex cursor-pointer text-neutral-500 hover:text-neutral-300"
          onClick={() => setOpen(true)}
        >
          <CircleQuestionMarkIcon size={16} />
        </button>
      </span>

      <Modal centered open={open} title={text} footer={null} onCancel={() => setOpen(false)}>
        {children}
        <DialogAction onClick={() => setOpen(false)}>{t('common.close')}</DialogAction>
      </Modal>
    </>
  );
};
