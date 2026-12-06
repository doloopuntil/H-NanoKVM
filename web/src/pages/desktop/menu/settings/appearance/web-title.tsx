import { useState } from 'react';
import { Input } from 'antd';
import { useAtom, useAtomValue } from 'jotai';
import { useTranslation } from 'react-i18next';

import * as api from '@/api/vm.ts';
import { fieldWidth } from '@/lib/antd-styles.ts';
import { attempt } from '@/lib/feedback.ts';
import { HNANOKVM_NAME } from '@/lib/hnanokvm.ts';
import { roleAtLeast } from '@/lib/role.ts';
import { roleAtom } from '@/jotai/account.ts';
import { webTitleAtom } from '@/jotai/settings.ts';
import { useSettingsLoad } from '@/hooks/useSettingsLoad.ts';
import { LabelTip } from '@/components/label-tip.tsx';
import { SettingRow } from '@/components/setting-rows.tsx';

export const WebTitle = () => {
  const { t } = useTranslation();
  const [webTitle, setWebTitle] = useAtom(webTitleAtom);

  const isAdmin = roleAtLeast(useAtomValue(roleAtom), 'admin');
  const [isLoading, setIsLoading] = useState(false);

  const isReady = useSettingsLoad(api.getWebTitle, (rsp) => {
    if (rsp.data?.title) {
      setWebTitle(rsp.data.title);
    }
  });

  function submit() {
    if (isLoading || !isAdmin) return;
    setIsLoading(true);

    attempt(() => api.setWebTitle(webTitle)).finally(() => {
      setIsLoading(false);
    });
  }

  return (
    <SettingRow
      label={
        <LabelTip
          text={t('settings.appearance.webTitle')}
          tip={t('settings.appearance.deviceWide')}
        />
      }
      description={t('settings.appearance.webTitleDesc')}
      inline
    >
      <Input
        disabled={isLoading || !isReady || !isAdmin}
        className={fieldWidth}
        value={webTitle}
        onChange={(e) => setWebTitle(e.target.value)}
        onPressEnter={submit}
        onBlur={submit}
        placeholder={HNANOKVM_NAME}
      />
    </SettingRow>
  );
};
