import { useEffect, useRef, useState, type RefObject } from 'react';
import { Alert, Button, Input, Modal, Switch, Tag, type InputRef } from 'antd';
import { useAtomValue } from 'jotai';
import { useTranslation } from 'react-i18next';

import * as api from '@/api/auth-totp.ts';
import type { TotpStatus } from '@/api/auth-totp.ts';
import { toast } from '@/lib/feedback.ts';
import { roleAtLeast } from '@/lib/role.ts';
import { roleAtom } from '@/jotai/account.ts';
import { useSettingsLoad } from '@/hooks/useSettingsLoad.ts';
import { SettingRow } from '@/components/setting-rows.tsx';

/** Copy text, falling back to execCommand where the Clipboard API is missing (plain HTTP). */
async function copyText(text: string, container: HTMLElement): Promise<boolean> {
  if (window.isSecureContext && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the legacy path.
    }
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  container.appendChild(area);
  area.focus();
  area.select();
  let copied: boolean;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }
  area.remove();
  return copied;
}

type Props = {
  /** Blocks navigation away while an enrolment is half-finished. */
  setIsLocked?: (locked: boolean) => void;
  /** Called once enrolment completes, for the forced-enrolment page. */
  onEnrolled?: () => void;
};

export const TotpEnrollment = ({ setIsLocked, onEnrolled }: Props) => {
  const { t } = useTranslation();
  // the policy covers every account, so only an administrator sets it
  const isAdmin = roleAtLeast(useAtomValue(roleAtom), 'admin');

  const [status, setStatus] = useState<TotpStatus | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const [secret, setSecret] = useState('');
  const [qrSvg, setQrSvg] = useState('');
  const [code, setCode] = useState('');

  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [password, setPassword] = useState('');
  // the current code, asked for when the second factor is changed or its backup codes reissued
  const [stepCode, setStepCode] = useState('');
  const [isDisabling, setIsDisabling] = useState(false);
  const [isStartingEnrolment, setIsStartingEnrolment] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isSavingRequired, setIsSavingRequired] = useState(false);
  // Codes from a fresh enrolment: onEnrolled must wait until they are acknowledged.
  const [enrolmentNeedsAck, setEnrolmentNeedsAck] = useState(false);
  const codesRef = useRef<HTMLDivElement>(null);
  const enrolPasswordRef = useRef<InputRef>(null);
  const enrolCodeRef = useRef<InputRef>(null);
  const regeneratePasswordRef = useRef<InputRef>(null);
  const disablePasswordRef = useRef<InputRef>(null);

  // antd focuses the dialog itself once it has opened, which overrides autoFocus.
  const focusWhenOpen = (ref: RefObject<InputRef | null>, open: boolean) => {
    if (open) ref.current?.focus();
  };

  const isEnrolling = Boolean(qrSvg);

  useSettingsLoad(api.getStatus, (rsp) => setStatus(rsp.data as TotpStatus));

  // An abandoned enrolment leaves a secret the user may already have scanned,
  // so keep them on the tab until they either confirm it or back out.
  useEffect(() => {
    setIsLocked?.(isEnrolling || backupCodes.length > 0);
  }, [isEnrolling, backupCodes.length, setIsLocked]);

  function refresh() {
    api
      .getStatus()
      .then((rsp) => {
        if (rsp.code === 0) {
          setStatus(rsp.data as TotpStatus);
        }
      })
      .catch((err) => console.log(err));
  }

  function startEnrollment() {
    if (isBusy || !password) return;
    setIsBusy(true);

    api
      .enroll(password)
      .then((rsp) => {
        if (rsp.code !== 0) {
          toast.error(rsp.msg || t('settings.account.totp.enrollFailed'));
          return;
        }
        setIsStartingEnrolment(false);
        setPassword('');
        setSecret(rsp.data.secret);
        setQrSvg(rsp.data.qrSvg);
        setCode('');
      })
      .catch((err) => toast.error(errorText(err, t('settings.account.totp.enrollFailed'))))
      .finally(() => setIsBusy(false));
  }

  function confirmEnrollment() {
    if (isBusy || !code.trim()) return;
    setIsBusy(true);

    api
      .confirm(code.trim())
      .then((rsp) => {
        if (rsp.code !== 0) {
          toast.error(rsp.msg || t('settings.account.totp.invalidCode'));
          return;
        }
        setBackupCodes(rsp.data.backupCodes || []);
        setQrSvg('');
        setSecret('');
        setCode('');
        setEnrolmentNeedsAck(true);
        refresh();
      })
      .catch((err) => toast.error(errorText(err, t('settings.account.totp.invalidCode'))))
      .finally(() => setIsBusy(false));
  }

  function cancelEnrollment() {
    setQrSvg('');
    setSecret('');
    setCode('');
  }

  function disable() {
    if (isBusy || !password || !stepCode.trim()) return;
    setIsBusy(true);

    api
      .disable(password, stepCode.trim())
      .then((rsp) => {
        if (rsp.code !== 0) {
          toast.error(rsp.msg || t('settings.account.totp.disableFailed'));
          return;
        }
        setIsDisabling(false);
        setPassword('');
        setStepCode('');
        refresh();
      })
      .catch((err) => toast.error(errorText(err, t('settings.account.totp.disableFailed'))))
      .finally(() => setIsBusy(false));
  }

  function regenerate() {
    if (isBusy || !password || !stepCode.trim()) return;
    setIsBusy(true);

    api
      .regenerateBackupCodes(password, stepCode.trim())
      .then((rsp) => {
        if (rsp.code !== 0) {
          toast.error(rsp.msg || t('settings.account.totp.regenerateFailed'));
          return;
        }
        setIsRegenerating(false);
        setPassword('');
        setStepCode('');
        setBackupCodes(rsp.data.backupCodes || []);
        refresh();
      })
      .catch((err) => toast.error(errorText(err, t('settings.account.totp.regenerateFailed'))))
      .finally(() => setIsBusy(false));
  }

  function changeRequired(required: boolean) {
    setIsSavingRequired(true);

    api
      .setRequired(required)
      .then((rsp) => {
        if (rsp.code !== 0) {
          toast.error(rsp.msg || t('settings.account.totp.requireFailed'));
          return;
        }
        setStatus((current) => current && { ...current, required });
      })
      .catch((err) => toast.error(errorText(err, t('settings.account.totp.requireFailed'))))
      .finally(() => setIsSavingRequired(false));
  }

  function copyBackupCodes() {
    copyText(backupCodes.join('\n'), codesRef.current ?? document.body).then((copied) => {
      if (copied) {
        toast.success(t('settings.account.totp.copied'));
      } else {
        toast.error(t('settings.account.totp.copyFailed'));
      }
    });
  }

  function downloadBackupCodes() {
    const url = URL.createObjectURL(
      new Blob([backupCodes.join('\n') + '\n'], { type: 'text/plain' })
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hnanokvm-backup-codes.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function acknowledgeBackupCodes() {
    setBackupCodes([]);
    if (enrolmentNeedsAck) {
      setEnrolmentNeedsAck(false);
      onEnrolled?.();
    }
  }

  function errorText(err: any, fallback: string) {
    const detail = err?.response?.data?.msg;
    return typeof detail === 'string' && detail ? detail : fallback;
  }

  const isEnabled = !!status?.enabled;

  return (
    <div className="flex flex-col gap-6">
      {/* Codes are derived from the clock, so enrolling before NTP succeeds
          would produce a secret whose codes could never be confirmed. */}
      {status && !status.clockSynced && !status.enabled && (
        <Alert type="warning" showIcon title={t('settings.account.totp.clockUnsynced')} />
      )}

      <SettingRow
        label={
          <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
            {t('settings.account.totp.authenticator')}
            {status?.required && !status.enabled && (
              <Tag color="blue" className="m-0">
                {t('settings.account.totp.required')}
              </Tag>
            )}
          </span>
        }
        description={t('settings.account.totp.description')}
        isSwitch
      >
        {/* On starts the enrolment; off asks for the password. A policy that
            requires it, or an unsynchronized clock, keeps it from changing. */}
        <Switch
          checked={isEnabled}
          disabled={!status || (status.enabled ? status.required : !status.clockSynced)}
          onChange={(checked) => (checked ? setIsStartingEnrolment(true) : setIsDisabling(true))}
        />
      </SettingRow>

      {isAdmin && (
        <SettingRow
          label={t('settings.account.totp.requireTitle')}
          description={t(
            !status || isEnabled
              ? 'settings.account.totp.requireDescription'
              : 'settings.account.totp.requireOff'
          )}
          isSwitch
        >
          <Switch
            checked={!!status?.required}
            disabled={!isEnabled}
            loading={isSavingRequired}
            onChange={changeRequired}
          />
        </SettingRow>
      )}

      <SettingRow
        label={t('settings.account.totp.regenerate')}
        description={
          isEnabled
            ? // Not named `count`: that would make i18next look for plural
              // key variants that the fork's extras mechanism does not add.
              t('settings.account.totp.remaining', { remaining: status?.backupCodesRemaining })
            : status
              ? t('settings.account.totp.regenerateOff')
              : undefined
        }
        inline
      >
        <Button disabled={!isEnabled} onClick={() => setIsRegenerating(true)}>
          {t('settings.account.totp.generate')}
        </Button>
      </SettingRow>

      {isEnabled && status?.backupCodesRemaining === 0 && (
        <Alert type="warning" showIcon title={t('settings.account.totp.noBackupCodes')} />
      )}

      <Modal
        open={isEnrolling}
        centered
        afterOpenChange={(open) => focusWhenOpen(enrolCodeRef, open)}
        title={t('settings.account.totp.enableTitle')}
        okText={t('settings.account.totp.confirm')}
        cancelText={t('common.cancel')}
        okButtonProps={{ loading: isBusy, disabled: !code.trim() }}
        mask={{ closable: false }}
        onOk={confirmEnrollment}
        onCancel={cancelEnrollment}
      >
        <div className="flex flex-col gap-3 py-2">
          <span className="text-sm text-neutral-400">{t('settings.account.totp.scan')}</span>
          <div className="flex justify-center rounded-sm bg-white p-3">
            <img
              src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg)}`}
              alt=""
              className="size-[180px]"
            />
          </div>
          <span className="text-sm text-neutral-500">{t('settings.account.totp.manualEntry')}</span>
          <code className="rounded-sm bg-neutral-800 p-2 text-base break-all">{secret}</code>
          <Input
            ref={enrolCodeRef}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onPressEnter={confirmEnrollment}
            placeholder={t('settings.account.totp.codePlaceholder')}
            inputMode="numeric"
            autoComplete="one-time-code"
          />
        </div>
      </Modal>

      {/* Backup codes are shown exactly once; only hashes are kept server-side. */}
      <Modal
        open={backupCodes.length > 0}
        centered
        closable={false}
        keyboard={false}
        mask={{ closable: false }}
        title={t('settings.account.totp.backupTitle')}
        footer={[
          <Button key="copy" onClick={copyBackupCodes}>
            {t('settings.account.totp.copy')}
          </Button>,
          <Button key="download" onClick={downloadBackupCodes}>
            {t('settings.account.totp.download')}
          </Button>,
          <Button key="saved" type="primary" onClick={acknowledgeBackupCodes}>
            {t('settings.account.totp.savedThem')}
          </Button>
        ]}
      >
        <div ref={codesRef} className="flex flex-col gap-3 py-2">
          <Alert type="warning" showIcon title={t('settings.account.totp.backupDescription')} />
          <div className="grid grid-cols-3 gap-2 rounded-sm bg-neutral-800 p-3 text-center font-mono text-sm">
            {backupCodes.map((backupCode) => (
              <span key={backupCode}>{backupCode}</span>
            ))}
          </div>
        </div>
      </Modal>

      <Modal
        open={isStartingEnrolment}
        centered
        afterOpenChange={(open) => focusWhenOpen(enrolPasswordRef, open)}
        title={t('settings.account.totp.enableTitle')}
        okText={t('settings.account.totp.continue')}
        cancelText={t('common.cancel')}
        okButtonProps={{ loading: isBusy, disabled: !password }}
        onOk={startEnrollment}
        onCancel={() => {
          setIsStartingEnrolment(false);
          setPassword('');
        }}
      >
        <div className="flex flex-col gap-3 py-2">
          <span className="text-sm text-neutral-400">
            {t('settings.account.totp.enableDescription')}
          </span>
          <Input.Password
            ref={enrolPasswordRef}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onPressEnter={startEnrollment}
            placeholder={t('settings.account.totp.passwordPlaceholder')}
          />
        </div>
      </Modal>

      <Modal
        open={isRegenerating}
        centered
        afterOpenChange={(open) => focusWhenOpen(regeneratePasswordRef, open)}
        title={t('settings.account.totp.regenerateTitle')}
        okText={t('settings.account.totp.generate')}
        cancelText={t('common.cancel')}
        okButtonProps={{ loading: isBusy, disabled: !password || !stepCode.trim() }}
        onOk={regenerate}
        onCancel={() => {
          setIsRegenerating(false);
          setPassword('');
          setStepCode('');
        }}
      >
        <div className="flex flex-col gap-3 py-2">
          <span className="text-sm text-neutral-400">
            {t('settings.account.totp.regenerateDescription')}
          </span>
          <Input.Password
            ref={regeneratePasswordRef}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onPressEnter={regenerate}
            placeholder={t('settings.account.totp.passwordPlaceholder')}
          />
          <Input
            value={stepCode}
            onChange={(e) => setStepCode(e.target.value)}
            onPressEnter={regenerate}
            placeholder={t('auth.totp.placeholderCode')}
            inputMode="numeric"
            autoComplete="one-time-code"
          />
        </div>
      </Modal>

      <Modal
        open={isDisabling}
        centered
        afterOpenChange={(open) => focusWhenOpen(disablePasswordRef, open)}
        title={t('settings.account.totp.disableTitle')}
        okText={t('settings.account.totp.disable')}
        cancelText={t('common.cancel')}
        okButtonProps={{ danger: true, loading: isBusy, disabled: !password || !stepCode.trim() }}
        onOk={disable}
        onCancel={() => {
          setIsDisabling(false);
          setPassword('');
          setStepCode('');
        }}
      >
        <div className="flex flex-col gap-3 py-2">
          <span className="text-sm text-neutral-400">
            {t('settings.account.totp.disableDescription')}
          </span>
          <Input.Password
            ref={disablePasswordRef}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t('settings.account.totp.passwordPlaceholder')}
          />
          <Input
            value={stepCode}
            onChange={(e) => setStepCode(e.target.value)}
            onPressEnter={disable}
            placeholder={t('auth.totp.placeholderCode')}
            inputMode="numeric"
            autoComplete="one-time-code"
          />
        </div>
      </Modal>
    </div>
  );
};
