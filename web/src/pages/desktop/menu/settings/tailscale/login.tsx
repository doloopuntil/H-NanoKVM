import { useState } from 'react';
import { Button } from 'antd';
import { useTranslation } from 'react-i18next';

import * as api from '@/api/extensions/tailscale.ts';
import { attempt } from '@/lib/feedback.ts';

type LoginProps = {
  onSuccess: () => void;
};

export const Login = ({ onSuccess }: LoginProps) => {
  const { t } = useTranslation();

  const [isLoading, setIsLoading] = useState(false);
  const [loginUrl, setLoginUrl] = useState('');

  function login() {
    if (isLoading) return;
    setIsLoading(true);

    attempt(() => api.login())
      .then((rsp) => {
        if (!rsp) return;

        const url = rsp.data.url;
        if (!url) {
          onSuccess();
          return;
        }

        setLoginUrl(url);
        window.open(url, '_blank');
        setTimeout(() => setLoginUrl(''), 10 * 60 * 1000);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }

  if (loginUrl === '') {
    return (
      <div className="flex justify-end">
        <Button type="primary" loading={isLoading} onClick={login}>
          {t('settings.tailscale.login')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="text-sm break-all">
          <span className="text-neutral-400">{t('settings.tailscale.loginAt')} </span>
          <a href={loginUrl} target="_blank" rel="noreferrer">
            {loginUrl}
          </a>
        </div>
        <span className="text-xs text-neutral-500">{t('settings.tailscale.urlPeriod')}</span>
      </div>

      <Button className="shrink-0" type="primary" onClick={onSuccess}>
        {t('settings.tailscale.loginSuccess')}
      </Button>
    </div>
  );
};
