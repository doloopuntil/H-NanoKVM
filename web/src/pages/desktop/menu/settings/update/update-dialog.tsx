import { useEffect, useState } from 'react';
import { Alert, Button, Modal } from 'antd';
import { useAtom } from 'jotai';
import { LoaderCircleIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { updateDialogAtom, type UpdateDialogState } from '@/jotai/settings.ts';
import { useLatest } from '@/hooks/useLatest.ts';

const POLL_MS = 3000;
// A normal raw install takes about three minutes plus the restart.
const SLOW_AFTER_SECONDS = 8 * 60;

// null: unreachable. Otherwise the failure message of the install, if it has failed.
async function probe(): Promise<{ failed: string } | null> {
  try {
    const rsp = await fetch('/api/system-update/status', {
      cache: 'no-store',
      signal: AbortSignal.timeout(2500)
    });
    // A restarted server may answer 401 until the session is renewed; it is still up.
    if (rsp.status === 401) return { failed: '' };
    if (!rsp.ok) return null;
    const body = await rsp.json();
    const progress = body?.data?.progress;
    return { failed: progress?.phase === 'failed' ? progress.message || 'failed' : '' };
  } catch {
    return null;
  }
}

function formatElapsed(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

type ProgressProps = {
  dialog: UpdateDialogState;
  onFailed: (message: string) => void;
};

// A system update writes the SD card and the device restarts, so this polls the server and
// reloads the page once it answers again after having been unreachable. An application update
// is watched by the caller, which reloads the page when the server is back.
const Progress = ({ dialog, onFailed }: ProgressProps) => {
  const { t } = useTranslation();
  const [elapsed, setElapsed] = useState(0);
  const [wentDown, setWentDown] = useState(false);
  const failedRef = useLatest(onFailed);
  const isSystem = dialog.kind === 'system';

  useEffect(() => {
    const started = Date.now();
    const tick = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    if (!isSystem) return;

    let down = false;
    let stopped = false;
    const poll = setInterval(async () => {
      const result = await probe();
      if (stopped) return;
      if (!result) {
        down = true;
        setWentDown(true);
      } else if (down) {
        window.location.reload();
      } else if (result.failed) {
        failedRef.current(result.failed);
      }
    }, POLL_MS);

    return () => {
      stopped = true;
      clearInterval(poll);
    };
  }, [isSystem, failedRef]);

  let text: string;
  if (isSystem) {
    text = wentDown
      ? t('settings.update.system.rawWaitRestarting')
      : t('settings.update.system.rawWaitWriting');
  } else {
    text =
      dialog.phase === 'restarting'
        ? t('settings.update.applicationWaitRestarting')
        : t('settings.update.applicationWaitInstalling', { version: dialog.version });
  }

  return (
    <div className="space-y-4 py-2">
      <div className="flex items-center gap-3">
        <LoaderCircleIcon className="animate-spin text-blue-400" size={24} />
        <span className="text-sm text-neutral-300">{text}</span>
        <span className="ml-auto font-mono text-sm text-neutral-400 tabular-nums">
          {formatElapsed(elapsed)}
        </span>
      </div>

      <div className="text-sm text-neutral-400">
        {isSystem
          ? t('settings.update.system.rawWaitDesc')
          : t('settings.update.applicationWaitDesc')}
      </div>

      {isSystem && elapsed >= SLOW_AFTER_SECONDS && (
        <Alert type="warning" showIcon title={t('settings.update.system.rawWaitSlow')} />
      )}
    </div>
  );
};

// Covers the whole page while an update installs, with the settings window closed behind it.
export const UpdateDialog = () => {
  const { t } = useTranslation();
  const [dialog, setDialog] = useAtom(updateDialogAtom);

  const running = dialog?.phase === 'installing' || dialog?.phase === 'restarting';
  const close = () => setDialog(null);
  // the progress states say what is happening; a result is titled by what was updated
  const title =
    dialog?.kind === 'application'
      ? t(
          running
            ? 'settings.update.applicationWaitTitle'
            : 'settings.update.applicationUpdateTitle'
        )
      : t(running ? 'settings.update.system.rawWaitTitle' : 'settings.update.systemUpdateTitle');

  return (
    <Modal
      open={!!dialog}
      closable={!running}
      mask={{ closable: !running }}
      keyboard={!running}
      onCancel={close}
      footer={running ? null : <Button onClick={close}>{t('common.close')}</Button>}
      centered
      title={title}
    >
      {dialog && running && (
        <Progress
          dialog={dialog}
          onFailed={(message) =>
            setDialog((current) => current && { ...current, phase: 'failed', message })
          }
        />
      )}
      {dialog?.phase === 'failed' && (
        <div className="py-2">
          <Alert type="error" showIcon title={dialog.message} />
        </div>
      )}
      {dialog?.phase === 'done' && (
        <div className="py-2 text-sm text-neutral-300">
          {t('settings.update.system.rebootRequired')}
        </div>
      )}
    </Modal>
  );
};
