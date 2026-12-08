import { useState } from 'react';
import { Switch } from 'antd';
import { useTranslation } from 'react-i18next';

import * as api from '@/api/extensions/tailscale.ts';
import { attempt } from '@/lib/feedback.ts';
import { InfoRow, SettingRow, SettingSection } from '@/components/setting-rows.tsx';

import { Login } from './login.tsx';
import { Logout } from './logout.tsx';
import type { State, Status } from './types.ts';

type DeviceProps = {
  status: Status;
  onSuccess: () => void;
  // reads the status again once the tunnel has been switched to the given state
  onSwitched: (expected: State) => Promise<void>;
};

export const Device = ({ status, onSuccess, onSwitched }: DeviceProps) => {
  const { t } = useTranslation();

  const isSignedIn = status.state === 'stopped' || status.state === 'running';

  const [isRunning, setIsRunning] = useState(status.state === 'running');
  const [isUpdating, setIsUpdating] = useState(false);

  // follow the polled status; a toggle sets isRunning until the next status arrives
  const [lastStatus, setLastStatus] = useState(status);
  if (lastStatus !== status) {
    setLastStatus(status);
    setIsRunning(status.state === 'running');
  }

  async function update() {
    if (isUpdating) return;
    setIsUpdating(true);

    const rsp = await attempt(() => (isRunning ? api.down() : api.up()));
    if (rsp) {
      setIsRunning(!isRunning);
      await onSwitched(isRunning ? 'stopped' : 'running');
    }

    setIsUpdating(false);
  }

  return (
    <SettingSection title={t('settings.network.connection')}>
      <SettingRow
        label={t('settings.wireguard.tunnel')}
        description={t('settings.tailscale.enableDesc')}
        isSwitch
      >
        <Switch checked={isRunning} loading={isUpdating} disabled={!isSignedIn} onClick={update} />
      </SettingRow>

      <div className="flex flex-col gap-3">
        <InfoRow label={t('settings.tailscale.deviceName')} value={status.name} />
        <InfoRow label={t('settings.tailscale.deviceIP')} value={status.ip} />
        <InfoRow label={t('settings.tailscale.account')} value={status.account} />
      </div>

      {status.state === 'notLogin' && <Login onSuccess={onSuccess} />}
      {isSignedIn && (
        <div className="flex justify-end">
          <Logout onSuccess={onSuccess} />
        </div>
      )}
    </SettingSection>
  );
};
