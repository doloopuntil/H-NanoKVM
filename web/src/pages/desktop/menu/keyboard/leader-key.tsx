import { Tooltip } from 'antd';
import { useAtom, useAtomValue } from 'jotai';
import { CommandIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import * as storage from '@/lib/localstorage.ts';
import { savePreferences } from '@/lib/preferences.ts';
import { leaderKeyAtom, leaderKeyEnabledAtom } from '@/jotai/keyboard.ts';
import { MenuRow } from '@/components/menu-rows.tsx';

// Switches the leader key on and off. The key itself is chosen in Settings > User > Preferences.
export const LeaderKey = () => {
  const { t } = useTranslation();
  const leaderKey = useAtomValue(leaderKeyAtom);
  const [isEnabled, setIsEnabled] = useAtom(leaderKeyEnabledAtom);
  const hasKey = leaderKey !== '';

  function toggle() {
    const enabled = !isEnabled;
    setIsEnabled(enabled);
    storage.setLeaderKeyEnabled(enabled);
    savePreferences();
  }

  const row = (
    <MenuRow
      icon={<CommandIcon size={16} />}
      active={hasKey && isEnabled}
      disabled={!hasKey}
      onClick={hasKey ? toggle : undefined}
    >
      {t('keyboard.leaderKey.title')}
    </MenuRow>
  );

  if (hasKey) return row;

  const path = [t('settings.title'), t('settings.user.title'), t('settings.appearance.title')];
  return (
    <Tooltip
      title={t('settings.about.changeIn', { path: path.join(' > ') })}
      placement="top"
      styles={{ root: { maxWidth: '270px' } }}
    >
      {row}
    </Tooltip>
  );
};
