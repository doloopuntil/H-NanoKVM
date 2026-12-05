import { useEffect, useState } from 'react';
import { Button, notification } from 'antd';
import { useTranslation } from 'react-i18next';

import { isPasswordUpdated } from '@/api/auth.ts';
import { getSkipModifyPassword, setSkipModifyPassword } from '@/lib/localstorage.ts';
import { ChangePasswordDialog } from '@/components/change-password-dialog.tsx';

export const Notification = () => {
  const { t } = useTranslation();
  const [isChanging, setIsChanging] = useState(false);
  const [api, contextHolder] = notification.useNotification();

  function openNotification() {
    api.warning({
      key: 'no_change_password',
      title: t('auth.changePassword'),
      description: t('auth.changePasswordDesc'),
      placement: 'topRight',
      actions: (
        <Button type="primary" onClick={changePassword}>
          {t('auth.ok')}
        </Button>
      ),
      duration: false,
      onClose: () => setSkipModifyPassword(true)
    });
  }

  function changePassword() {
    api.destroy();
    setIsChanging(true);
  }

  useEffect(() => {
    const skip = getSkipModifyPassword();
    if (skip) return;

    isPasswordUpdated().then((rsp) => {
      if (rsp.code === 0 && !rsp.data.isUpdated) {
        openNotification();
      }
    });
    // the password is checked once, when the page opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      {contextHolder}
      <ChangePasswordDialog open={isChanging} onClose={() => setIsChanging(false)} />
    </>
  );
};
