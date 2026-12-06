import { useEffect, useState } from 'react';
import { Input, Radio } from 'antd';
import { useAtom } from 'jotai';
import { useTranslation } from 'react-i18next';

import { fieldWidth } from '@/lib/antd-styles.ts';
import { getOperatingSystem } from '@/lib/browser.ts';
import * as storage from '@/lib/localstorage.ts';
import { savePreferences } from '@/lib/preferences.ts';
import { leaderKeyAtom } from '@/jotai/keyboard.ts';
import { DialogHint } from '@/components/dialog-parts.tsx';
import { LabelHelp } from '@/components/label-help.tsx';
import { SettingRow } from '@/components/setting-rows.tsx';

const MODES = ['simultaneous', 'sequential'];

// The key is named after this browser's keyboard, not the on-screen keyboard's system.
const isMac = getOperatingSystem() === 'macOS';

// The key that starts a shortcut. It is switched on and off in the menu bar's Keyboard menu.
export const LeaderKeySetting = () => {
  const { t } = useTranslation();
  const [leaderKey, setLeaderKey] = useAtom(leaderKeyAtom);
  const [isFocused, setIsFocused] = useState(false);

  const optionalKeys = [
    { value: 'ShiftRight', label: t('keyboard.leaderKey.shiftRight') },
    { value: 'ControlRight', label: t('keyboard.leaderKey.ctrlRight') },
    {
      value: 'MetaRight',
      label: t(isMac ? 'keyboard.leaderKey.metaRightMac' : 'keyboard.leaderKey.metaRight')
    }
  ];

  function update(code: string) {
    setLeaderKey(code);
    storage.setLeaderKey(code);
    savePreferences();
  }

  // In the capture phase, so that Escape does not close the Settings dialog on its way.
  useEffect(() => {
    if (!isFocused) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();

      setLeaderKey(event.code);
      storage.setLeaderKey(event.code);
      savePreferences();
    };

    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isFocused, setLeaderKey]);

  const help = (
    <>
      <DialogHint>{t('keyboard.leaderKey.desc')}</DialogHint>
      <div className="flex flex-col gap-3 text-sm text-neutral-300">
        {MODES.map((mode) => (
          <div key={mode} className="flex flex-col gap-0.5">
            <span className="font-medium">{t(`keyboard.leaderKey.${mode}.title`)}</span>
            <span>{t(`keyboard.leaderKey.${mode}.desc1`)}</span>
            <span className="text-neutral-500">{t(`keyboard.leaderKey.${mode}.desc2`)}</span>
          </div>
        ))}
      </div>
    </>
  );

  return (
    <>
      <SettingRow
        label={<LabelHelp text={t('keyboard.leaderKey.title')}>{help}</LabelHelp>}
        description={t('keyboard.leaderKey.tip')}
        inline
      >
        <Input
          className={fieldWidth}
          styles={{ input: { textAlign: 'right' } }}
          value={leaderKey}
          allowClear
          placeholder={t('keyboard.leaderKey.placeholder')}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          // the keys are captured, so a change can only be the clear button
          onChange={(e) => {
            if (!e.target.value) update('');
          }}
        />
      </SettingRow>

      <div className="flex justify-end">
        <Radio.Group
          optionType="button"
          value={leaderKey}
          options={optionalKeys}
          onChange={(e) => update(e.target.value)}
        />
      </div>
    </>
  );
};
