import { useState } from 'react';
import { Tag } from 'antd';
import { useTranslation } from 'react-i18next';

import * as api from '@/api/vm.ts';
import { useSettingsLoad } from '@/hooks/useSettingsLoad.ts';
import { InfoRow } from '@/components/setting-rows.tsx';

const DASH = '-';

// The badge sits after the label, in a span that wraps it under a long translation.
const ClockLabel = ({ text, overdrive }: { text: string; overdrive: string | null }) => (
  <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
    {text}
    {overdrive && (
      <Tag color="orange" className="m-0">
        {overdrive}
      </Tag>
    )}
  </span>
);

// The clocks the device booted with. The boot fixes them, so they are read once.
export const Clocks = () => {
  const { t } = useTranslation();
  const [cpuMhz, setCpuMhz] = useState<number | null>(null);
  const [videoMhz, setVideoMhz] = useState<number | null>(null);
  const [overdrive, setOverdrive] = useState(false);

  useSettingsLoad(api.getMonitor, (rsp) => {
    setCpuMhz(rsp.data?.cpuMhz ?? null);
    setVideoMhz(rsp.data?.videoMhz ?? null);
    setOverdrive(!!rsp.data?.overdrive);
  });

  const badge = overdrive ? t('settings.system.monitor.overdrive') : null;

  return (
    <div className="space-y-3">
      <InfoRow
        label={<ClockLabel text={t('settings.system.monitor.processorClock')} overdrive={badge} />}
        description={t('settings.system.monitor.cpuClockCaption')}
        value={cpuMhz !== null ? `${cpuMhz} MHz` : DASH}
      />
      <InfoRow
        label={<ClockLabel text={t('settings.system.monitor.videoClock')} overdrive={badge} />}
        description={t('settings.system.monitor.videoClockCaption')}
        value={videoMhz !== null ? `${videoMhz} MHz` : DASH}
      />
    </div>
  );
};
