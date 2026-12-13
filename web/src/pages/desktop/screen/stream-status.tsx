import { useEffect, useState } from 'react';
import { notification, Spin } from 'antd';
import { useTranslation } from 'react-i18next';

import * as authApi from '@/api/auth.ts';

// connecting: until the first frame; live: frames arrive; failed: lost, the view retries.
export type StreamState = 'connecting' | 'live' | 'failed';

const NOTICE_KEY = 'stream_connection_failed';
// A short drop, such as the player reconnecting at once, stays unannounced.
const NOTICE_DELAY_MS = 2000;
// Nothing may come for a long time (no HDMI signal); the capture status says why.
const SPINNER_MAX_MS = 5000;

function Connecting() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), SPINNER_MAX_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-[2px]">
      <Spin size="large" />
    </div>
  );
}

function FailedNotice() {
  const { t } = useTranslation();
  const [api, contextHolder] = notification.useNotification();

  useEffect(() => {
    // An ended login also ends the stream; the 401 of this call sends the page to the login.
    authApi.getAccount().catch(() => undefined);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      api.error({
        key: NOTICE_KEY,
        title: t('screen.connectionFailed.title'),
        description: t('screen.connectionFailed.description'),
        placement: 'topRight',
        closable: false,
        duration: false
      });
    }, NOTICE_DELAY_MS);

    return () => {
      clearTimeout(timer);
      api.destroy(NOTICE_KEY);
    };
  }, [api, t]);

  return contextHolder;
}

export function StreamStatus({ state }: { state: StreamState }) {
  if (state === 'connecting') return <Connecting />;
  if (state === 'failed') return <FailedNotice />;
  return null;
}
