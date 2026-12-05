import { useEffect, useState } from 'react';
import { useAtomValue } from 'jotai';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';

import * as totpApi from '@/api/auth-totp.ts';
import * as api from '@/api/auth.ts';
import { removeToken } from '@/lib/cookie.ts';
import { roleAtLeast } from '@/lib/role.ts';
import { roleAtom, usernameAtom } from '@/jotai/account.ts';

import { PasswordDialog } from './password-dialog.tsx';

type Props = {
  open: boolean;
  onClose: () => void;
};

// Changing your own password. It ends every session, so the account signs in again.
export const ChangePasswordDialog = ({ open, onClose }: Props) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const username = useAtomValue(usernameAtom);
  const isAdmin = roleAtLeast(useAtomValue(roleAtom), 'admin');

  // a second factor is asked for when the account has one
  const [totpEnabled, setTotpEnabled] = useState(false);

  useEffect(() => {
    if (!open) return;
    totpApi
      .getStatus()
      .then((rsp) => setTotpEnabled(rsp.code === 0 && !!rsp.data?.enabled))
      .catch(() => {});
  }, [open]);

  async function submit({
    verify,
    password,
    code
  }: {
    verify: string;
    password: string;
    code?: string;
  }) {
    if (!username) return t('auth.error');

    try {
      const rsp: any = await api.changePassword(username, verify, password, code);
      if (rsp.code === 0) {
        removeToken();
        navigate('/auth/login', { replace: true });
        return null;
      }
      if (rsp.code === -2) return t('auth.wrongCurrentPassword');
      if (rsp.code === -6) return t('auth.totp.invalidCode');
      if (rsp.code === -1 && rsp.msg) return rsp.msg as string;
    } catch (err: any) {
      const detail = err?.response?.data?.msg;
      if (typeof detail === 'string' && detail) return detail;
    }
    return t('auth.error');
  }

  return (
    <PasswordDialog
      open={open}
      title={t('auth.changePassword')}
      okText={t('auth.changePassword')}
      verifyPlaceholder={t('auth.placeholderCurrentPassword')}
      help={isAdmin ? <AdminHelp /> : undefined}
      withCode={totpEnabled}
      onSubmit={submit}
      onClose={onClose}
    />
  );
};

const AdminHelp = () => {
  const { t } = useTranslation();
  return (
    <>
      {t('auth.tips.change1')}
      <ul className="mt-1 list-disc pl-6">
        <li>{t('auth.tips.change2')}</li>
        <li>{t('auth.tips.change3')}</li>
      </ul>
    </>
  );
};
