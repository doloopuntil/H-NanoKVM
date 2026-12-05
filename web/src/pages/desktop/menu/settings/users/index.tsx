import { useState } from 'react';
import { Button, Input, Modal, Popconfirm, Select } from 'antd';
import { useAtomValue } from 'jotai';
import { useTranslation } from 'react-i18next';

import * as api from '@/api/auth.ts';
import { attempt, toast } from '@/lib/feedback.ts';
import { isRole, ROLES, type Role } from '@/lib/role.ts';
import { usernameAtom } from '@/jotai/account.ts';
import { usePopconfirmColor } from '@/hooks/usePopconfirmColor.ts';
import { useSettingsLoadState } from '@/hooks/useSettingsLoad.ts';
import { PageHeader } from '@/components/page-header.tsx';
import { confirmOkProps } from '@/components/popconfirm-ok.ts';
import { SectionDivider, SettingRow, SettingSection } from '@/components/setting-rows.tsx';

type User = {
  username: string;
  role: Role;
  totpEnabled: boolean;
};

export const Users = () => {
  const { t } = useTranslation();
  const popconfirmColor = usePopconfirmColor();
  const self = useAtomValue(usernameAtom);

  const [users, setUsers] = useState<User[]>([]);
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<Role>('operator');
  const [isAdding, setIsAdding] = useState(false);
  const [resetUser, setResetUser] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  const { status, reload } = useSettingsLoadState(api.listUsers, (rsp) =>
    setUsers((rsp.data as User[]).filter((user) => isRole(user.role)).map((user) => ({ ...user })))
  );

  const roleOptions = ROLES.map((role) => ({
    value: role,
    label: t(`settings.users.roles.${role}`)
  }));

  function add() {
    setIsAdding(true);
    attempt(() => api.createUser(newName.trim(), newPassword, newRole))
      .then((rsp) => {
        if (!rsp) return;
        toast.success(t('settings.users.added'));
        setNewName('');
        setNewPassword('');
        reload();
      })
      .finally(() => setIsAdding(false));
  }

  function changeRole(username: string, role: Role) {
    attempt(() => api.setUserRole(username, role)).then((rsp) => {
      if (rsp) toast.success(t('settings.users.roleChanged'));
      reload();
    });
  }

  function closeReset() {
    setResetUser(null);
    setResetPassword('');
    setAdminPassword('');
  }

  function reset() {
    if (!resetUser) return;
    setIsResetting(true);
    attempt(() => api.resetUserPassword(resetUser, resetPassword, adminPassword))
      .then((rsp) => {
        if (!rsp) return;
        toast.success(t('settings.users.resetDone'));
        closeReset();
      })
      .finally(() => setIsResetting(false));
  }

  function remove(username: string) {
    attempt(() => api.deleteUser(username)).then((rsp) => {
      if (rsp) toast.success(t('settings.users.deleted'));
      reload();
    });
  }

  const ready = status === 'ready';

  return (
    <>
      <PageHeader title={t('settings.users.title')} />

      <div className="flex min-w-0 flex-col gap-6">
        <SettingSection title={t('settings.users.existing')}>
          {users.map((user) => (
            <SettingRow
              key={user.username}
              label={user.username}
              description={user.username === self ? t('settings.users.you') : undefined}
            >
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Select
                  className="w-36"
                  value={user.role}
                  options={roleOptions}
                  disabled={!ready}
                  onChange={(role) => changeRole(user.username, role)}
                />
                <Button disabled={!ready} onClick={() => setResetUser(user.username)}>
                  {t('settings.users.reset')}
                </Button>
                <Popconfirm
                  color={popconfirmColor}
                  placement="topRight"
                  title={t('settings.users.deleteTitle', { username: user.username })}
                  okText={t('common.delete')}
                  okButtonProps={confirmOkProps}
                  cancelText={t('common.cancel')}
                  onConfirm={() => remove(user.username)}
                >
                  <Button danger disabled={!ready || user.username === self}>
                    {t('common.delete')}
                  </Button>
                </Popconfirm>
              </div>
            </SettingRow>
          ))}
        </SettingSection>

        <SectionDivider />

        <SettingSection title={t('settings.users.newTitle')}>
          <SettingRow label={t('auth.placeholderUsername')}>
            <Input
              className="w-full text-right sm:w-48"
              value={newName}
              maxLength={64}
              autoComplete="off"
              onChange={(e) => setNewName(e.target.value)}
            />
          </SettingRow>

          <SettingRow label={t('auth.placeholderPassword')}>
            <Input.Password
              className="w-full sm:w-48"
              value={newPassword}
              autoComplete="new-password"
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </SettingRow>

          <SettingRow label={t('settings.users.role')} description={t('settings.users.roleHelp')}>
            <Select
              className="w-full sm:w-48"
              value={newRole}
              options={roleOptions}
              onChange={setNewRole}
            />
          </SettingRow>

          <div className="flex justify-end">
            <Button
              type="primary"
              loading={isAdding}
              disabled={!ready || !newName.trim() || !newPassword}
              onClick={add}
            >
              {t('settings.users.add')}
            </Button>
          </div>
        </SettingSection>
      </div>

      <Modal
        open={resetUser !== null}
        title={t('settings.users.resetTitle', { username: resetUser ?? '' })}
        okText={t('settings.users.reset')}
        cancelText={t('common.cancel')}
        okButtonProps={{ disabled: !resetPassword || !adminPassword, loading: isResetting }}
        centered
        destroyOnHidden
        onOk={reset}
        onCancel={closeReset}
      >
        <p className="mb-3 text-sm text-neutral-400">{t('settings.users.resetHelp')}</p>
        <Input.Password
          value={resetPassword}
          placeholder={t('settings.users.newPassword')}
          autoComplete="new-password"
          onChange={(e) => setResetPassword(e.target.value)}
        />
        <Input.Password
          className="mt-3"
          value={adminPassword}
          placeholder={t('settings.users.yourPassword')}
          autoComplete="current-password"
          onChange={(e) => setAdminPassword(e.target.value)}
          onPressEnter={reset}
        />
      </Modal>
    </>
  );
};
