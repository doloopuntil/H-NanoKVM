import { useState } from 'react';
import { Button, Input, Modal, Popconfirm, Select, Tooltip } from 'antd';
import { useAtomValue } from 'jotai';
import { useTranslation } from 'react-i18next';

import * as api from '@/api/auth.ts';
import { attempt, toast } from '@/lib/feedback.ts';
import { isRole, ROLES, type Role } from '@/lib/role.ts';
import { usernameAtom } from '@/jotai/account.ts';
import { usePopconfirmColor } from '@/hooks/usePopconfirmColor.ts';
import { useSettingsLoadState } from '@/hooks/useSettingsLoad.ts';
import { DialogHint } from '@/components/dialog-parts.tsx';
import { PageHeader } from '@/components/page-header.tsx';
import { PasswordDialog, type PasswordForm } from '@/components/password-dialog.tsx';
import { confirmOkProps } from '@/components/popconfirm-ok.ts';
import { SectionDivider, SettingRow, SettingSection } from '@/components/setting-rows.tsx';

type RoleOption = { value: Role; label: string };

// A select as wide as the widest role, so that every row has the same width and it is no wider
// than it needs to be: the hidden copies of the labels size the cell the select fills.
const RoleSelect = ({
  value,
  options,
  disabled,
  onChange
}: {
  value: Role;
  options: RoleOption[];
  disabled: boolean;
  onChange: (role: Role) => void;
}) => (
  <div className="inline-grid">
    <Select
      className="col-start-1 row-start-1 w-full"
      popupMatchSelectWidth={false}
      value={value}
      options={options}
      disabled={disabled}
      onChange={onChange}
    />
    <div
      aria-hidden
      className="invisible col-start-1 row-start-1 flex h-0 flex-col overflow-hidden pr-[34px] pl-[11px] text-sm whitespace-nowrap"
    >
      {options.map((option) => (
        <span key={option.value}>{option.label}</span>
      ))}
    </div>
  </div>
);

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
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [resetUser, setResetUser] = useState<string | null>(null);

  const { status, reload } = useSettingsLoadState(api.listUsers, (rsp) =>
    setUsers((rsp.data as User[]).filter((user) => isRole(user.role)).map((user) => ({ ...user })))
  );

  const roleOptions = ROLES.map((role) => ({
    value: role,
    label: t(`settings.users.roles.${role}`)
  }));

  function add() {
    if (isAdding || !newName.trim() || !newPassword) return;
    setIsAdding(true);
    attempt(() => api.createUser(newName.trim(), newPassword, newRole))
      .then((rsp) => {
        if (!rsp) return;
        toast.success(t('settings.users.added'));
        setIsAddOpen(false);
        reload();
      })
      .finally(() => setIsAdding(false));
  }

  function clearNew() {
    setNewName('');
    setNewPassword('');
    setNewRole('operator');
  }

  function changeRole(username: string, role: Role) {
    attempt(() => api.setUserRole(username, role)).then((rsp) => {
      if (rsp) toast.success(t('settings.users.roleChanged'));
      reload();
    });
  }

  async function reset({ verify, password }: PasswordForm) {
    if (!resetUser) return null;
    try {
      const rsp = await api.resetUserPassword(resetUser, password, verify);
      if (rsp.code === 0) {
        toast.success(t('settings.users.resetDone'));
        setResetUser(null);
        return null;
      }
      if (rsp.code === -2) return t('settings.users.wrongPassword');
      if (rsp.code === -1 && rsp.msg) return rsp.msg as string;
    } catch (err: any) {
      const detail = err?.response?.data?.msg;
      if (typeof detail === 'string' && detail) return detail;
    }
    return t('common.actionFailed');
  }

  function remove(username: string) {
    attempt(() => api.deleteUser(username)).then((rsp) => {
      if (rsp) toast.success(t('settings.users.deleted'));
      reload();
    });
  }

  const ready = status === 'ready';
  const profilePath = [t('settings.user.title'), t('settings.account.title')].join(' > ');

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
                <RoleSelect
                  value={user.role}
                  options={roleOptions}
                  disabled={!ready}
                  onChange={(role) => changeRole(user.username, role)}
                />
                {user.username === self ? (
                  <Tooltip
                    title={t('settings.about.changeIn', { path: profilePath })}
                    placement="top"
                    styles={{ root: { maxWidth: '270px' } }}
                  >
                    <span className="inline-flex">
                      <Button disabled>{t('settings.users.reset')}</Button>
                    </span>
                  </Tooltip>
                ) : (
                  <Button disabled={!ready} onClick={() => setResetUser(user.username)}>
                    {t('settings.users.reset')}
                  </Button>
                )}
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

        <div className="flex justify-end">
          <Button type="primary" disabled={!ready} onClick={() => setIsAddOpen(true)}>
            {t('settings.users.add')}
          </Button>
        </div>
      </div>

      <Modal
        open={isAddOpen}
        title={t('settings.users.newTitle')}
        okText={t('settings.users.add')}
        cancelText={t('common.cancel')}
        okButtonProps={{ disabled: !newName.trim() || !newPassword, loading: isAdding }}
        centered
        destroyOnHidden
        afterClose={clearNew}
        onOk={add}
        onCancel={() => setIsAddOpen(false)}
      >
        <DialogHint>{t('settings.users.newHint')}</DialogHint>

        <div className="flex flex-col gap-3">
          <Input
            value={newName}
            maxLength={64}
            autoComplete="off"
            placeholder={t('auth.placeholderUsername')}
            onChange={(e) => setNewName(e.target.value)}
          />
          <Input.Password
            value={newPassword}
            autoComplete="new-password"
            placeholder={t('auth.placeholderPassword')}
            onChange={(e) => setNewPassword(e.target.value)}
            onPressEnter={add}
          />
          <Select value={newRole} options={roleOptions} onChange={setNewRole} />
        </div>
      </Modal>

      <PasswordDialog
        open={resetUser !== null}
        title={t('settings.users.resetTitle', { username: resetUser ?? '' })}
        okText={t('settings.users.reset')}
        verifyPlaceholder={t('settings.users.yourPassword')}
        help={t('settings.users.resetHelp')}
        onSubmit={reset}
        onClose={() => setResetUser(null)}
      />
    </>
  );
};
