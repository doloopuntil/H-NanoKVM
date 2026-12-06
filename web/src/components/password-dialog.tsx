import { useState, type ReactNode } from 'react';
import { Input, Modal } from 'antd';
import { useTranslation } from 'react-i18next';

export type PasswordForm = { verify: string; password: string; code?: string };

type Props = {
  open: boolean;
  title: string;
  okText: string;
  // The password that proves who is asking: the account's own, or the administrator's.
  verifyPlaceholder: string;
  help?: ReactNode;
  withCode?: boolean;
  // Resolves to null when done, or to the message to show in the dialog.
  onSubmit: (form: PasswordForm) => Promise<string | null>;
  onClose: () => void;
};

// A password has to stay out of quotes and slashes: it is also written to system files.
const ILLEGAL = /['"\\/]/;

// One dialog for every password change, so they all look and behave alike.
export const PasswordDialog = ({
  open,
  title,
  okText,
  verifyPlaceholder,
  help,
  withCode,
  onSubmit,
  onClose
}: Props) => {
  const { t } = useTranslation();

  const [verify, setVerify] = useState('');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const filled = !!verify && !!password && !!again && (!withCode || !!code.trim());

  function clear() {
    setVerify('');
    setPassword('');
    setAgain('');
    setCode('');
    setError('');
  }

  function submit() {
    if (!filled || isSaving) return;
    if (password !== again) return setError(t('auth.differentPassword'));
    if (ILLEGAL.test(password)) return setError(t('auth.illegalPassword'));

    setError('');
    setIsSaving(true);
    onSubmit({ verify, password, code: withCode ? code.trim() : undefined })
      .then((message) => message && setError(message))
      .finally(() => setIsSaving(false));
  }

  return (
    <Modal
      open={open}
      title={title}
      okText={okText}
      cancelText={t('common.cancel')}
      okButtonProps={{ disabled: !filled, loading: isSaving }}
      centered
      destroyOnHidden
      afterClose={clear}
      onOk={submit}
      onCancel={onClose}
    >
      <div className="flex flex-col gap-3">
        {help && <div className="text-sm text-neutral-400">{help}</div>}

        <Input.Password
          value={verify}
          placeholder={verifyPlaceholder}
          autoComplete="current-password"
          onChange={(e) => setVerify(e.target.value)}
        />
        <Input.Password
          value={password}
          placeholder={t('auth.placeholderNewPassword')}
          autoComplete="new-password"
          onChange={(e) => setPassword(e.target.value)}
        />
        <Input.Password
          value={again}
          placeholder={t('auth.placeholderPassword2')}
          autoComplete="new-password"
          onChange={(e) => setAgain(e.target.value)}
          onPressEnter={withCode ? undefined : submit}
        />
        {withCode && (
          <Input
            value={code}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder={t('auth.totp.placeholderCode')}
            onChange={(e) => setCode(e.target.value)}
            onPressEnter={submit}
          />
        )}

        {error && <div className="text-sm text-red-400">{error}</div>}
      </div>
    </Modal>
  );
};
