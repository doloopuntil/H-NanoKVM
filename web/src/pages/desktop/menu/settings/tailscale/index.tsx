import { useState } from 'react';
import { Alert } from 'antd';
import { LoaderCircleIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import * as api from '@/api/extensions/tailscale.ts';
import { useSettingsLoadState } from '@/hooks/useSettingsLoad.ts';
import { PageHeader } from '@/components/page-header.tsx';
import { SectionDivider, SettingSection } from '@/components/setting-rows.tsx';

import { Device } from './device.tsx';
import { Install } from './install.tsx';
import { Memory } from './memory.tsx';
import { Service } from './service.tsx';
import { Swap } from './swap.tsx';
import type { Status } from './types.ts';
import { Uninstall } from './uninstall.tsx';

type TailscaleProps = {
  setIsLocked: (isLocked: boolean) => void;
};

export const Tailscale = ({ setIsLocked }: TailscaleProps) => {
  const { t } = useTranslation();

  const [status, setStatus] = useState<Status>();
  const { status: loadStatus, reload } = useSettingsLoadState(api.getStatus, (rsp) =>
    setStatus(rsp.data)
  );
  const isLoading = loadStatus === 'loading';
  const isInstalled = !!status && status.state !== 'notInstall';

  return (
    <>
      <PageHeader title={t('settings.tailscale.title')} />

      {isLoading ? (
        <div className="flex w-full items-center justify-center gap-2 pt-5 text-neutral-500">
          <LoaderCircleIcon className="animate-spin" size={16} />
          <span>{t('settings.tailscale.loading')}</span>
        </div>
      ) : (
        <div className="flex min-w-0 flex-col gap-6">
          {status?.state === 'notInstall' && (
            <Install setIsLocked={setIsLocked} onSuccess={reload} />
          )}

          {status?.state === 'notRunning' && (
            <Alert type="info" showIcon title={t('settings.tailscale.notRunning')} />
          )}

          {status?.state === 'notLogin' && (
            <Alert type="info" showIcon title={t('settings.tailscale.notLogin')} />
          )}

          {isInstalled && <Device status={status} onSuccess={reload} />}

          {isInstalled && (
            <>
              <SectionDivider />

              <SettingSection title={t('settings.tailscale.performance')}>
                <Memory />
                <Swap />
              </SettingSection>

              <SectionDivider />

              <Service enabled={status.state !== 'notRunning'} onSuccess={reload} />

              <SectionDivider />

              <div className="flex flex-wrap justify-end gap-2">
                <Uninstall onSuccess={reload} />
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
};
