import { useState } from 'react';
import { Button } from 'antd';
import { useTranslation } from 'react-i18next';

import * as api from '@/api/extensions/tailscale.ts';
import { attempt } from '@/lib/feedback.ts';
import { SettingRow, SettingSection } from '@/components/setting-rows.tsx';

type RunProps = {
  onSuccess: () => void;
};

export const Run = ({ onSuccess }: RunProps) => {
  const { t } = useTranslation();

  const [isLoading, setIsLoading] = useState(false);

  function run() {
    if (isLoading) return;
    setIsLoading(true);

    attempt(() => api.start())
      .then((rsp) => {
        if (rsp) onSuccess();
      })
      .finally(() => {
        setIsLoading(false);
      });
  }

  return (
    <SettingSection title={t('settings.network.connection')}>
      <SettingRow label={t('settings.tailscale.notRunning')} inline>
        <Button type="primary" loading={isLoading} onClick={run}>
          {t('settings.tailscale.run')}
        </Button>
      </SettingRow>
    </SettingSection>
  );
};
