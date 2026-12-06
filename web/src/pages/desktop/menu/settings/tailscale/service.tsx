import { useState } from 'react';
import { Button, Popconfirm, Switch } from 'antd';
import { useTranslation } from 'react-i18next';

import * as api from '@/api/extensions/tailscale.ts';
import { attempt, toast } from '@/lib/feedback.ts';
import { usePopconfirmColor } from '@/hooks/usePopconfirmColor.ts';
import { SettingRow, SettingSection } from '@/components/setting-rows.tsx';

type ServiceProps = {
  // the service runs, and starts at boot
  enabled: boolean;
  onSuccess: () => void;
};

const POLL_INTERVAL_MS = 2000;
const POLL_ATTEMPTS = 10;

async function waitUntilRunning(): Promise<boolean> {
  for (let i = 0; i < POLL_ATTEMPTS; i++) {
    const rsp = await attempt(() => api.getStatus(), { quiet: true });
    if (rsp && rsp.data?.state !== 'notRunning') return true;
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }
  return false;
}

type Loading = '' | 'restarting' | 'starting' | 'stopping';

export const Service = ({ enabled, onSuccess }: ServiceProps) => {
  const { t } = useTranslation();
  const popconfirmColor = usePopconfirmColor();

  const [loading, setLoading] = useState<Loading>('');

  async function run(action: Exclude<Loading, ''>, request: typeof api.restart) {
    if (loading !== '') return;
    setLoading(action);

    const rsp = await attempt(() => request());
    // the daemon reports "not running" for a while after it starts
    if (rsp && action !== 'stopping' && !(await waitUntilRunning())) {
      toast.error(t('settings.tailscale.startTimeout'));
    }

    setLoading('');
    onSuccess();
  }

  return (
    <SettingSection title={t('settings.tailscale.service')}>
      <SettingRow
        label={t('settings.tailscale.bootTitle')}
        description={t('settings.tailscale.bootDesc')}
        isSwitch
      >
        {/* turning it off asks first; turning it on needs no question */}
        <Popconfirm
          color={popconfirmColor}
          title={t('settings.tailscale.stop')}
          description={t('settings.tailscale.stopConfirm')}
          onConfirm={() => run('stopping', api.stop)}
          okText={t('settings.tailscale.okBtn')}
          cancelText={t('settings.tailscale.cancelBtn')}
          placement="topRight"
          styles={{ root: { maxWidth: 360 } }}
          disabled={!enabled || loading !== ''}
        >
          <Switch
            checked={enabled}
            loading={loading === 'starting' || loading === 'stopping'}
            onClick={enabled ? undefined : () => run('starting', api.start)}
          />
        </Popconfirm>
      </SettingRow>

      <SettingRow
        label={t('settings.tailscale.restartTitle')}
        description={t('settings.tailscale.restartDesc')}
        inline
      >
        <Popconfirm
          color={popconfirmColor}
          title={t('settings.tailscale.restart')}
          onConfirm={() => run('restarting', api.restart)}
          okText={t('settings.tailscale.okBtn')}
          cancelText={t('settings.tailscale.cancelBtn')}
          placement="topRight"
          disabled={loading !== ''}
        >
          <Button loading={loading === 'restarting'} disabled={!enabled || loading !== ''}>
            {t('settings.tailscale.restartBtn')}
          </Button>
        </Popconfirm>
      </SettingRow>
    </SettingSection>
  );
};
