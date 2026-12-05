import { useState } from 'react';
import { Switch } from 'antd';
import { useAtom, useAtomValue } from 'jotai';
import {
  BotIcon,
  DiscIcon,
  DownloadIcon,
  FileJsonIcon,
  MaximizeIcon,
  NetworkIcon,
  PowerIcon,
  SquareTerminalIcon,
  XIcon
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

import * as downloadApi from '@/api/download.ts';
import * as vmApi from '@/api/vm.ts';
import { attempt, confirm } from '@/lib/feedback.ts';
import * as ls from '@/lib/localstorage.ts';
import { savePreferences } from '@/lib/preferences.ts';
import { roleAtLeast, type Role } from '@/lib/role.ts';
import { roleAtom } from '@/jotai/account.ts';
import { menuDisabledItemsAtom } from '@/jotai/settings.ts';
import { useSettingsLoad } from '@/hooks/useSettingsLoad.ts';
import { LabelTip } from '@/components/label-tip.tsx';
import { SettingRow, SettingSection } from '@/components/setting-rows.tsx';

import { RemoteDownloadEnable } from './remote-download-enable.tsx';

// The role an icon needs: the menu hides the others, so there is nothing to switch.
const ICON_ROLE: Record<string, Role> = {
  image: 'operator',
  wol: 'operator',
  power: 'operator',
  remoteDownload: 'admin',
  terminal: 'admin',
  script: 'admin',
  picoclaw: 'admin'
};

// What a role that may not read the setting gets instead of asking the device.
const noSetting = () => Promise.resolve({ code: 0, msg: '', data: {} });

export const MenuIcons = () => {
  const { t } = useTranslation();
  const role = useAtomValue(roleAtom);
  const isAdmin = roleAtLeast(role, 'admin');

  const [menuDisabledItems, setMenuDisabledItems] = useAtom(menuDisabledItemsAtom);
  const [isTerminalLoading, setIsTerminalLoading] = useState(false);
  const [isRemoteDownloadEnabled, setIsRemoteDownloadEnabled] = useState(false);
  const [isRemoteDownloadLoading, setIsRemoteDownloadLoading] = useState(false);
  const [isRemoteDownloadDialogOpen, setIsRemoteDownloadDialogOpen] = useState(false);

  const allItems = [
    { key: 'image', icon: <DiscIcon size={16} /> },
    {
      key: 'remoteDownload',
      icon: <DownloadIcon size={16} />,
      label: 'settings.appearance.menuBar.remoteDownload',
      deviceWide: true
    },
    { key: 'terminal', icon: <SquareTerminalIcon size={16} />, deviceWide: true },
    { key: 'script', icon: <FileJsonIcon size={16} /> },
    { key: 'wol', icon: <NetworkIcon size={16} /> },
    { key: 'picoclaw', icon: <BotIcon size={16} /> },
    { key: 'power', icon: <PowerIcon size={16} /> },
    { key: 'fullscreen', icon: <MaximizeIcon size={16} />, label: 'fullscreen.toggle' },
    { key: 'collapse', icon: <XIcon size={16} />, label: 'menu.collapse' }
  ];

  const itemLabel = (item: { key: string; label?: string }) =>
    item.label ? t(item.label) : t(`${item.key}.title`);

  const items = allItems.filter((item) => roleAtLeast(role, ICON_ROLE[item.key] ?? 'viewer'));

  const isTerminalReady = useSettingsLoad(isAdmin ? vmApi.getTerminalEnabled : noSetting, (rsp) => {
    if (typeof rsp.data?.enabled === 'boolean') {
      setItemVisible('terminal', rsp.data.enabled);
    }
  });

  const isRemoteDownloadReady = useSettingsLoad(
    isAdmin ? downloadApi.getRemoteImageDownloadEnabled : noSetting,
    (rsp) => {
      if (typeof rsp.data?.remoteEnabled === 'boolean') {
        setIsRemoteDownloadEnabled(rsp.data.remoteEnabled);
      }
    }
  );

  function saveItems(newItems: string[]) {
    setMenuDisabledItems(newItems);
    ls.setMenuDisabledItems(newItems);
    savePreferences();
  }

  function setItemVisible(key: string, visible: boolean) {
    const newItems = visible
      ? menuDisabledItems.filter((item) => item !== key)
      : Array.from(new Set([...menuDisabledItems, key]));

    saveItems(newItems);
  }

  function updateItems(key: string) {
    const enabled = !menuDisabledItems.includes(key);
    const nextEnabled = !enabled;

    if (key === 'terminal') {
      if (nextEnabled) {
        confirm({
          title: t('settings.appearance.menuBar.terminalWarningTitle'),
          content: t('settings.appearance.menuBar.terminalWarningDesc'),
          okText: t('settings.appearance.menuBar.terminalWarningConfirm'),
          danger: true,
          onOk: () => updateTerminal(true)
        });
      } else {
        updateTerminal(false);
      }
      return;
    }

    if (key === 'remoteDownload') {
      if (!isRemoteDownloadEnabled) {
        setIsRemoteDownloadDialogOpen(true);
      } else {
        updateRemoteDownload(false);
      }
      return;
    }

    setItemVisible(key, nextEnabled);
  }

  function updateTerminal(enabled: boolean) {
    if (isTerminalLoading) return;
    setIsTerminalLoading(true);

    return attempt(() => vmApi.setTerminalEnabled(enabled))
      .then((rsp) => {
        if (!rsp) return;
        setItemVisible('terminal', enabled);
      })
      .finally(() => setIsTerminalLoading(false));
  }

  function updateRemoteDownload(enabled: boolean) {
    if (isRemoteDownloadLoading) return;
    setIsRemoteDownloadLoading(true);

    return attempt(() => downloadApi.setRemoteImageDownloadEnabled(enabled))
      .then((rsp) => {
        if (!rsp) return;
        setIsRemoteDownloadEnabled(enabled);
      })
      .finally(() => setIsRemoteDownloadLoading(false));
  }

  function itemChecked(key: string) {
    if (key === 'remoteDownload') {
      return isRemoteDownloadEnabled;
    }
    return !menuDisabledItems.includes(key);
  }

  function itemLoading(key: string) {
    if (key === 'terminal') {
      return isTerminalLoading;
    }
    if (key === 'remoteDownload') {
      return isRemoteDownloadLoading;
    }
    return false;
  }

  function itemDisabled(key: string) {
    if (key === 'terminal') return !isTerminalReady;
    if (key === 'remoteDownload') return !isRemoteDownloadReady;
    return false;
  }

  return (
    <>
      <SettingSection
        title={t('settings.appearance.menuBar.icons')}
        description={t('settings.appearance.menuBar.iconsDesc')}
      >
        {items.map((item) => (
          <SettingRow
            key={item.key}
            label={
              <span className="flex min-w-0 items-center gap-2">
                <span className="shrink-0 text-neutral-400">{item.icon}</span>
                <span className="min-w-0 wrap-break-word">
                  {item.deviceWide ? (
                    <LabelTip text={itemLabel(item)} tip={t('settings.appearance.deviceWide')} />
                  ) : (
                    itemLabel(item)
                  )}
                </span>
              </span>
            }
            isSwitch
          >
            <Switch
              checked={itemChecked(item.key)}
              loading={itemLoading(item.key)}
              disabled={itemDisabled(item.key)}
              onChange={() => updateItems(item.key)}
            />
          </SettingRow>
        ))}
      </SettingSection>

      <RemoteDownloadEnable
        open={isRemoteDownloadDialogOpen}
        onClose={() => setIsRemoteDownloadDialogOpen(false)}
        onEnabled={() => setIsRemoteDownloadEnabled(true)}
      />
    </>
  );
};
