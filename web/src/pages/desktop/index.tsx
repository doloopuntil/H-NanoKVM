import { useEffect, useState } from 'react';
import i18n from '@/i18n';
import { Splitter } from 'antd';
import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { useTranslation } from 'react-i18next';

import * as authApi from '@/api/auth.ts';
import { savedKeyboardLanguage, savedKeyboardSystem } from '@/lib/keyboard-layout.ts';
import * as storage from '@/lib/localstorage.ts';
import { loadForAccount } from '@/lib/preferences.ts';
import { isRole, roleAtLeast } from '@/lib/role.ts';
import { client } from '@/lib/websocket.ts';
import { roleAtom, usernameAtom } from '@/jotai/account.ts';
import {
  keyboardLanguageAtom,
  keyboardSystemAtom,
  leaderKeyAtom,
  leaderKeyEnabledAtom
} from '@/jotai/keyboard.ts';
import { picoclawChatOpenAtom } from '@/jotai/picoclaw.ts';
import { resolutionAtom, videoModeAtom } from '@/jotai/screen.ts';
import { layoutModeAtom } from '@/jotai/settings.ts';
import { useIsDesktopLayout } from '@/hooks/useResponsiveLayout.ts';
import { Head } from '@/components/head.tsx';

import { CaptureStatusOverlay, useCaptureStatus } from './capture-status';
import { Keyboard } from './keyboard';
import { Menu } from './menu';
import { MobileLocalKeyboard } from './mobile-local-keyboard';
import { Mouse } from './mouse';
import { Notification } from './notification.tsx';
import { Sidebar as PicoclawSidebar } from './picoclaw';
import { ActionOverlay } from './picoclaw/action-overlay.tsx';
import { Screen } from './screen';
import { TlsConfirm } from './tls-confirm.tsx';
import { VirtualKeyboard } from './virtual-keyboard';

function getVideoMode() {
  const isH264DirectSupported = window.location.protocol === 'https:' && !!window.VideoDecoder;
  const defaultVideoMode = 'mjpeg';
  const validVideoModes = ['mjpeg', 'h264', 'direct'];

  const cookieVideoMode = storage.getVideoMode();
  if (cookieVideoMode) {
    if (!validVideoModes.includes(cookieVideoMode)) {
      storage.setVideoMode(defaultVideoMode);
      return defaultVideoMode;
    }
    if (cookieVideoMode === 'direct' && !isH264DirectSupported) {
      storage.setVideoMode(defaultVideoMode);
      return defaultVideoMode;
    }
    return cookieVideoMode;
  }

  return defaultVideoMode;
}

export const Desktop = () => {
  const { t } = useTranslation();
  const isDesktopLayout = useIsDesktopLayout();
  const [activeVideoMode] = useState(getVideoMode);
  const [picoclawSidebarWidth, setPicoclawSidebarWidth] = useState(420);
  const captureStatus = useCaptureStatus(activeVideoMode);

  const [videoMode, setVideoMode] = useAtom(videoModeAtom);
  const [resolution, setResolution] = useAtom(resolutionAtom);
  const isPicoclawChatOpen = useAtomValue(picoclawChatOpenAtom);
  const [role, setRole] = useAtom(roleAtom);
  const setUsername = useSetAtom(usernameAtom);
  const setLayoutMode = useSetAtom(layoutModeAtom);
  const setLeaderKey = useSetAtom(leaderKeyAtom);
  const setLeaderKeyEnabled = useSetAtom(leaderKeyEnabledAtom);
  const setKeyboardLanguage = useSetAtom(keyboardLanguageAtom);
  const setKeyboardSystem = useSetAtom(keyboardSystemAtom);
  const canControl = roleAtLeast(role, 'operator');
  const isAdmin = roleAtLeast(role, 'admin');

  // The menu and the input handlers wait for the role, so nothing appears and then goes away.
  // A failed answer leaves the least a role can do; the server refuses the rest anyway.
  useEffect(() => {
    let cancelled = false;
    authApi
      .getAccount()
      .then(async (rsp) => {
        if (cancelled) return;
        const known = rsp.code === 0 && isRole(rsp.data?.role);
        // The account's preferences go in before the menu mounts, which reads them.
        const prefs = known ? await loadForAccount() : null;
        if (cancelled) return;
        if (prefs?.language && i18n.language !== prefs.language)
          i18n.changeLanguage(prefs.language);
        if (prefs?.layoutMode) setLayoutMode(prefs.layoutMode);
        setLeaderKey(storage.getLeaderKey());
        setLeaderKeyEnabled(storage.getLeaderKeyEnabled());
        setKeyboardLanguage(savedKeyboardLanguage() ?? 'en');
        setKeyboardSystem(savedKeyboardSystem() ?? 'win');
        setRole(known ? rsp.data.role : 'viewer');
        setUsername(rsp.data?.username ?? '');
      })
      .catch((err) => {
        console.log(err);
        if (!cancelled) setRole('viewer');
      });
    return () => {
      cancelled = true;
    };
  }, [
    setRole,
    setUsername,
    setLayoutMode,
    setLeaderKey,
    setLeaderKeyEnabled,
    setKeyboardLanguage,
    setKeyboardSystem
  ]);

  useEffect(() => {
    client.connect();

    setVideoMode(activeVideoMode);

    const res = storage.getResolution() || { width: 0, height: 0 };
    setResolution(res);

    return () => {
      client.close();
    };
  }, [activeVideoMode, setResolution, setVideoMode]);

  function handleSplitterResize(sizes: number[]) {
    const nextSidebarWidth = sizes[1];
    if (typeof nextSidebarWidth === 'number' && nextSidebarWidth > 0) {
      setPicoclawSidebarWidth(nextSidebarWidth);
    }
  }

  return (
    <div className="h-dvh w-screen overflow-hidden bg-neutral-950">
      <Head title={t('head.desktop')} />

      {isDesktopLayout && <Notification />}
      {isAdmin && <TlsConfirm />}

      {role && videoMode && resolution && (
        <div className="relative flex size-full min-h-0 min-w-0">
          <Menu />
          <div className="size-full min-h-0 min-w-0">
            <Splitter
              className="size-full"
              style={{ height: '100%', width: '100%' }}
              onResize={handleSplitterResize}
            >
              <Splitter.Panel min="45%">
                <div
                  id="kvm-pointer-surface"
                  className="relative size-full min-h-0 min-w-0 overflow-hidden bg-black"
                >
                  <Screen />
                  <CaptureStatusOverlay status={captureStatus} />
                </div>
              </Splitter.Panel>
              <Splitter.Panel
                size={isDesktopLayout && isPicoclawChatOpen ? picoclawSidebarWidth : 0}
                min={isDesktopLayout && isPicoclawChatOpen ? 340 : 0}
                max="45%"
                resizable={isDesktopLayout && isPicoclawChatOpen}
              >
                {isAdmin && isDesktopLayout && isPicoclawChatOpen ? <PicoclawSidebar /> : null}
              </Splitter.Panel>
            </Splitter>
          </div>
          {isAdmin && <ActionOverlay />}
          {canControl && (
            <>
              <Mouse />
              <Keyboard />
              <MobileLocalKeyboard />
            </>
          )}
        </div>
      )}

      {isAdmin && !isDesktopLayout && isPicoclawChatOpen ? (
        <div className="fixed inset-x-0 top-14 bottom-0 z-980 overflow-hidden bg-[#0d0d0f] shadow-2xl">
          <PicoclawSidebar />
        </div>
      ) : null}

      {canControl && <VirtualKeyboard />}
    </div>
  );
};
