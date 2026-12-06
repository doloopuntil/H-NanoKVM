import { Segmented, Select } from 'antd';
import { useAtom } from 'jotai';
import { useTranslation } from 'react-i18next';

import { fieldWidth } from '@/lib/antd-styles.ts';
import * as storage from '@/lib/localstorage.ts';
import { savePreferences } from '@/lib/preferences.ts';
import { keyboardLanguageAtom, keyboardSystemAtom } from '@/jotai/keyboard.ts';
import { SettingRow } from '@/components/setting-rows.tsx';

const LANGUAGES = [
  { value: 'en', label: 'keyboard.dropdownEnglish' },
  { value: 'fr', label: 'keyboard.dropdownFrench' },
  { value: 'de', label: 'keyboard.dropdownGerman' },
  { value: 'es', label: 'keyboard.dropdownSpanish' },
  { value: 'it', label: 'keyboard.dropdownItalian' },
  { value: 'ru', label: 'keyboard.dropdownRussian' },
  { value: 'ko', label: 'keyboard.dropdownKorean' },
  { value: 'ja', label: 'keyboard.dropdownJapanese' }
];

// The layout language of the on-screen keyboard, and Windows or Mac modifier keys.
export const KeyboardLayoutSetting = () => {
  const { t } = useTranslation();
  const [language, setLanguage] = useAtom(keyboardLanguageAtom);
  const [system, setSystem] = useAtom(keyboardSystemAtom);

  function selectLanguage(value: string) {
    setLanguage(value);
    storage.setKeyboardLanguage(value);
    savePreferences();
  }

  function selectSystem(value: string) {
    setSystem(value);
    storage.setKeyboardSystem(value);
    savePreferences();
  }

  return (
    <>
      <SettingRow
        label={t('settings.appearance.keyboardLanguage')}
        description={t('settings.appearance.keyboardLanguageDesc')}
        inline
      >
        <Select
          value={language}
          className={fieldWidth}
          options={LANGUAGES.map((item) => ({ value: item.value, label: t(item.label) }))}
          onSelect={selectLanguage}
        />
      </SettingRow>

      <SettingRow
        label={t('settings.appearance.keyboardSystem')}
        description={t('settings.appearance.keyboardSystemDesc')}
        inline
      >
        <Segmented
          value={system}
          options={[
            { value: 'win', label: 'Windows' },
            { value: 'mac', label: 'Mac' }
          ]}
          onChange={(value) => selectSystem(value)}
        />
      </SettingRow>
    </>
  );
};
