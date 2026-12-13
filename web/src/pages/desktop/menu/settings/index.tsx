import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { Badge, Modal, Tooltip } from 'antd';
import clsx from 'clsx';
import { useAtomValue, useSetAtom } from 'jotai';
import {
  ActivityIcon,
  BrickWallIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CircleArrowUpIcon,
  ClockIcon,
  CpuIcon,
  GaugeIcon,
  GlobeIcon,
  InfoIcon,
  NetworkIcon,
  PaletteIcon,
  RadioTowerIcon,
  ScrollTextIcon,
  ServerCogIcon,
  SettingsIcon,
  ShieldEllipsisIcon,
  SlidersHorizontalIcon,
  UserRoundIcon,
  UsersRoundIcon
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import semver from 'semver';

import * as api from '@/api/application.ts';
import { attempt, takeToastResults, type ToastResult } from '@/lib/feedback.ts';
import * as ls from '@/lib/localstorage.ts';
import { roleAtLeast } from '@/lib/role.ts';
import { roleAtom } from '@/jotai/account.ts';
import { isKeyboardEnableAtom } from '@/jotai/keyboard.ts';
import { closeSettingsRequestAtom, submenuOpenCountAtom } from '@/jotai/settings.ts';
import { useIsTouchLayout } from '@/hooks/useResponsiveLayout.ts';
import { Tailscale as TailscaleIcon } from '@/components/icons/tailscale';
import { PageFooterSlotContext, PageHeaderSlotContext } from '@/components/page-header-slot.ts';
import { SettingsLoadGroup } from '@/components/settings-load-group.tsx';
import { RESULT_SECONDS, SettingsResult } from '@/components/settings-result.tsx';
import { ScrollArea } from '@/components/ui/scroll-area';

import { About } from './about';
import { Account } from './account';
import { Appearance } from './appearance';
import { Device } from './device';
import { System, type SystemSection } from './system';
import { Tailscale } from './tailscale';
import { UpdateDialog } from './update/update-dialog.tsx';
import { Users } from './users';
import { Wireguard } from './wireguard';

type Tab = {
  id: string;
  icon: ReactNode;
  title: string;
  component?: ReactNode;
  // a group has no page of its own; choosing it opens its first subpage
  children?: Tab[];
};

export const Settings = () => {
  const { t } = useTranslation();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const isAdmin = roleAtLeast(useAtomValue(roleAtom), 'admin');
  const [currentTab, setCurrentTab] = useState('about');
  // the groups open on the desktop; they start closed
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  const scrollViewportRef = useRef<HTMLDivElement>(null);
  const [headerSlot, setHeaderSlot] = useState<HTMLDivElement | null>(null);
  const [footerSlot, setFooterSlot] = useState<HTMLDivElement | null>(null);
  const isTouchLayout = useIsTouchLayout();
  // the page column's side padding; the right one includes the scrollbar's
  const footerPadding = isTouchLayout ? 'px-4' : 'pr-7.5 pl-6';

  const [isUpdateAvailable, setIsUpdateAvailable] = useState(false);
  const setIsKeyboardEnable = useSetAtom(isKeyboardEnableAtom);
  const setSubmenuOpenCount = useSetAtom(submenuOpenCountAtom);
  const closeRequest = useAtomValue(closeSettingsRequestAtom);
  const isModalOpenRef = useRef(false);
  isModalOpenRef.current = isModalOpen;
  const [result, setResult] = useState<ToastResult | null>(null);

  // the results of what happens in the window show in its result bar
  useEffect(() => {
    if (!isModalOpen) return;
    return takeToastResults(setResult);
  }, [isModalOpen]);

  useEffect(() => {
    if (!result || result.kind === 'error' || result.kind === 'warning') return;
    const timer = setTimeout(() => setResult(null), RESULT_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [result]);

  const systemTab = (section: SystemSection, icon: ReactNode, title: string): Tab => ({
    id: `system.${section}`,
    icon,
    title,
    component: <System section={section} setIsLocked={setIsLocked} />
  });

  const allTabs: Tab[] = [
    {
      id: 'about',
      icon: <InfoIcon size={16} />,
      title: t('settings.about.title'),
      component: <About />
    },
    {
      id: 'device',
      icon: <CpuIcon size={16} />,
      title: t('settings.device.title'),
      component: <Device />
    },
    {
      id: 'user',
      icon: <SlidersHorizontalIcon size={16} />,
      title: t('settings.user.title'),
      children: [
        {
          id: 'user.account',
          icon: <UserRoundIcon size={16} />,
          title: t('settings.account.title'),
          component: <Account setIsLocked={setIsLocked} />
        },
        {
          id: 'user.appearance',
          icon: <PaletteIcon size={16} />,
          title: t('settings.appearance.title'),
          component: <Appearance />
        },
        ...(isAdmin
          ? [
              {
                id: 'user.users',
                icon: <UsersRoundIcon size={16} />,
                title: t('settings.users.title'),
                component: <Users />
              }
            ]
          : [])
      ]
    },
    {
      id: 'networking',
      icon: <GlobeIcon size={16} />,
      title: t('settings.networking.title'),
      children: [
        systemTab('network', <NetworkIcon size={16} />, t('settings.network.title')),
        systemTab('services', <RadioTowerIcon size={16} />, t('settings.system.sections.services')),
        systemTab('firewall', <BrickWallIcon size={16} />, t('settings.system.sections.firewall')),
        {
          id: 'networking.wireguard',
          icon: <ShieldEllipsisIcon size={16} />,
          title: t('settings.wireguard.title'),
          component: <Wireguard />
        },
        {
          id: 'networking.tailscale',
          icon: <TailscaleIcon />,
          title: t('settings.tailscale.title'),
          component: <Tailscale setIsLocked={setIsLocked} />
        }
      ]
    },
    {
      id: 'system',
      icon: <ServerCogIcon size={16} />,
      title: t('settings.system.title'),
      children: [
        systemTab('time', <ClockIcon size={16} />, t('settings.system.sections.time')),
        systemTab(
          'systemLog',
          <ScrollTextIcon size={16} />,
          t('settings.system.sections.systemLog')
        ),
        systemTab(
          'performance',
          <GaugeIcon size={16} />,
          t('settings.system.sections.performance')
        ),
        systemTab('monitor', <ActivityIcon size={16} />, t('settings.system.sections.monitor')),
        systemTab('updates', <CircleArrowUpIcon size={16} />, t('settings.update.title'))
      ]
    }
  ];
  // everyone has About and the user group; the rest changes the device
  const tabs = isAdmin ? allTabs : allTabs.filter((tab) => ['about', 'user'].includes(tab.id));

  const pages = tabs.flatMap((tab) => tab.children ?? [tab]);
  const currentGroup = tabs.find((tab) => tab.children?.some((child) => child.id === currentTab));

  useEffect(() => {
    // only an administrator has the Updates page the badge points to
    const skip = ls.getSkipUpdate();
    if (isAdmin && !skip) {
      checkForUpdates();
    }
    // the role is known when the settings open
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scrollViewportRef.current?.scrollTo({ top: 0, left: 0 });
  }, [currentTab]);

  function checkForUpdates() {
    attempt(() => api.getVersion(), { quiet: true }).then((rsp: any) => {
      if (!rsp?.data?.current || !rsp.data.latest) {
        return;
      }

      if (semver.gt(rsp.data.latest, rsp.data.current)) {
        setIsUpdateAvailable(true);
      }
    });
  }

  function changeTab(tab: string) {
    if (isLocked) {
      return;
    }

    setCurrentTab(tab);
    setResult(null);

    if (isUpdateAvailable && tab === 'system.updates') {
      setIsUpdateAvailable(false);
      ls.setSkipUpdate(true);
    }
  }

  function openModal() {
    setIsModalOpen(true);
    setIsKeyboardEnable(false);
    setSubmenuOpenCount((count) => count + 1);
  }

  function closeModal() {
    if (isLocked) {
      return;
    }

    finishClose();
  }

  function finishClose() {
    setIsKeyboardEnable(true);
    setIsModalOpen(false);
    setResult(null);
    setCurrentTab('about');
    setSubmenuOpenCount((count) => Math.max(0, count - 1));
  }

  // something in a tab (a change that reboots the device) asks for the dialog to close
  useEffect(() => {
    if (closeRequest === 0 || !isModalOpenRef.current) return;
    finishClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closeRequest]);

  function toggleGroup(id: string) {
    setOpenGroups((groups) =>
      groups.includes(id) ? groups.filter((group) => group !== id) : [...groups, id]
    );
  }

  function renderTab(tab: Tab, isChild = false) {
    const firstPage = tab.children?.[0];
    const isActive = tab.id === currentTab || (!!tab.children && currentGroup === tab);
    const isOpen = openGroups.includes(tab.id);
    // a closed group carries the dot of the page inside it
    const showBadge =
      isUpdateAvailable &&
      (tab.id === 'system.updates' || (tab.id === 'system' && (!isOpen || isTouchLayout)));
    const label = (
      <span
        className={clsx(
          isTouchLayout
            ? 'mt-1 block text-center text-xs leading-tight whitespace-nowrap'
            : 'hidden truncate text-sm sm:block'
        )}
      >
        {tab.title}
      </span>
    );

    return (
      <div
        key={tab.id}
        className={clsx(
          'cursor-pointer rounded-lg select-none',
          isTouchLayout
            ? 'flex flex-auto flex-col items-center justify-center px-1 py-2'
            : clsx('flex items-center gap-2 sm:px-3', isChild ? 'py-1.5 pl-2 sm:pl-8' : 'p-2'),
          // on the desktop a group is only a label; its subpage carries the selection
          isActive && (!tab.children || isTouchLayout)
            ? 'bg-neutral-700/50'
            : 'hover:bg-neutral-700/50',
          tab.children && !isTouchLayout && 'text-neutral-400'
        )}
        onClick={() => {
          if (tab.children && !isTouchLayout) {
            toggleGroup(tab.id);
          } else if (firstPage && currentGroup !== tab) {
            changeTab(firstPage.id);
          } else if (!tab.children) {
            changeTab(tab.id);
          }
        }}
      >
        <div className="flex size-4 items-center justify-center">{tab.icon}</div>
        {showBadge ? (
          <Badge dot color="blue" offset={[6, 3]}>
            {label}
          </Badge>
        ) : (
          label
        )}
        {tab.children && !isTouchLayout && (
          <span className="ml-auto hidden sm:block">
            {isOpen ? <ChevronDownIcon size={16} /> : <ChevronRightIcon size={16} />}
          </span>
        )}
      </div>
    );
  }

  return (
    <>
      <Tooltip
        title={isTouchLayout ? undefined : t('settings.title')}
        placement="bottom"
        mouseEnterDelay={0.6}
        open={isTouchLayout ? false : undefined}
      >
        <div
          className="flex size-7.5 cursor-pointer items-center justify-center rounded-sm hover:bg-neutral-700/80"
          onClick={openModal}
        >
          <Badge dot={isUpdateAvailable} color="blue" offset={[0, 2]}>
            <div className="text-neutral-300 hover:text-white">
              <SettingsIcon size={18} />
            </div>
          </Badge>
        </div>
      </Tooltip>

      <Modal
        open={isModalOpen}
        width={isTouchLayout ? '100vw' : '80%'}
        centered={!isTouchLayout}
        footer={null}
        destroyOnHidden={true}
        onCancel={closeModal}
        // a running bundle upload locks the window until it ends or fails
        closable={!isLocked}
        mask={{ closable: !isLocked }}
        keyboard={!isLocked}
        className={isTouchLayout ? 'settings-modal-mobile' : undefined}
        style={
          isTouchLayout
            ? { maxWidth: 'none', margin: 0, paddingBottom: 0, top: 0 }
            : { maxWidth: '1024px' }
        }
        styles={{
          container: {
            padding: 0,
            ...(isTouchLayout ? { height: '100dvh', overflow: 'hidden', borderRadius: 0 } : {})
          },
          body: isTouchLayout ? { height: '100%' } : undefined
        }}
      >
        <div
          className={clsx(
            'outline outline-1 outline-neutral-700',
            isTouchLayout
              ? 'flex h-dvh w-full max-w-[100vw] flex-col overflow-hidden rounded-none'
              : 'flex h-[82.5vh] max-h-177.5 rounded-lg'
          )}
        >
          <div
            className={clsx(
              isTouchLayout
                ? 'shrink-0 border-b border-neutral-700 bg-neutral-900/95 pt-[env(safe-area-inset-top)]'
                : 'flex h-full max-w-65 flex-col gap-0.5 rounded-l-lg bg-neutral-800/90 px-1 sm:w-1/5 md:w-1/4 md:px-2'
            )}
          >
            <div
              className={clsx(
                isTouchLayout
                  ? 'flex min-h-11 items-center px-3 pr-12 text-base'
                  : 'hidden px-3 pt-10 text-xl sm:block'
              )}
            >
              {t('settings.title')}
            </div>
            {!isTouchLayout && <div className="h-10 sm:h-5" />}
            <ScrollArea
              className={clsx(
                isTouchLayout
                  ? 'flex flex-wrap gap-1 px-1 pb-2'
                  : 'flex min-h-0 flex-1 flex-col gap-0.5 pb-3'
              )}
            >
              {tabs.map((tab) => (
                <Fragment key={tab.id}>
                  {renderTab(tab)}
                  {/* desktop: the subpages sit under their group; touch: they get their own row */}
                  {!isTouchLayout &&
                    openGroups.includes(tab.id) &&
                    tab.children?.map((child) => renderTab(child, true))}
                </Fragment>
              ))}
            </ScrollArea>
            {isTouchLayout && currentGroup && (
              <div className="flex flex-wrap gap-1 border-t border-neutral-700 px-2 py-2">
                {currentGroup.children?.map((child) => renderTab(child, true))}
              </div>
            )}
          </div>

          <PageHeaderSlotContext.Provider value={headerSlot}>
            <PageFooterSlotContext.Provider value={footerSlot}>
              <div
                className={clsx(
                  'bg-settings-panel flex w-full max-w-full min-w-0 flex-col',
                  isTouchLayout ? 'min-h-0 flex-1 rounded-none' : 'h-full rounded-r-lg'
                )}
              >
                {/* the page header, outside the scroll area; the right padding is the scrollbar's */}
                {!isTouchLayout && (
                  <div ref={setHeaderSlot} className="shrink-0 pt-10 pr-7.5 pl-6" />
                )}

                <ScrollArea
                  viewportRef={scrollViewportRef}
                  className={clsx(
                    'min-h-0 w-full max-w-full flex-1 overflow-x-hidden overscroll-x-none',
                    isTouchLayout ? 'px-4' : '[scrollbar-gutter:stable] px-6'
                  )}
                >
                  <div className="flex min-h-full w-full min-w-0 justify-center">
                    <div
                      className={clsx(
                        'min-w-0',
                        isTouchLayout ? 'w-full max-w-full' : 'w-full max-w-2xl',
                        isTouchLayout
                          ? 'pt-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]'
                          : 'pt-8 pb-10'
                      )}
                    >
                      <SettingsLoadGroup key={currentTab} slot>
                        {pages.find((tab) => tab.id === currentTab)?.component}
                      </SettingsLoadGroup>
                    </div>
                  </div>
                </ScrollArea>

                {/* the SaveBar of the page, outside the scroll area */}
                <div ref={setFooterSlot} className={clsx('shrink-0 empty:hidden', footerPadding)} />

                {result && (
                  <div className={clsx('shrink-0', footerPadding)}>
                    <SettingsResult result={result} onDismiss={() => setResult(null)} />
                  </div>
                )}
              </div>
            </PageFooterSlotContext.Provider>
          </PageHeaderSlotContext.Provider>
        </div>
      </Modal>

      <UpdateDialog />
    </>
  );
};
