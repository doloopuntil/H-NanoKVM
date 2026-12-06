import { useRef } from 'react';
import { Divider } from 'antd';
import clsx from 'clsx';
import { useAtomValue } from 'jotai';
import { GripVerticalIcon } from 'lucide-react';
import Draggable, { DraggableData, DraggableEvent } from 'react-draggable';
import { useTranslation } from 'react-i18next';

import { HNANOKVM_MARK_SRC, HNANOKVM_NAME, HNANOKVM_SHORT_NAME } from '@/lib/hnanokvm.ts';
import { roleAtLeast } from '@/lib/role.ts';
import { roleAtom } from '@/jotai/account.ts';
import { keyboardLedStatusVisibleAtom, menuDisabledItemsAtom } from '@/jotai/settings.ts';
import { useMenuBounds } from '@/hooks/useMenuBounds.ts';
import { useMenuVisibility } from '@/hooks/useMenuVisibility.ts';
import { useIsDesktopLayout } from '@/hooks/useResponsiveLayout.ts';

import { KeyboardLedStatus } from '../keyboard-led-status';
import { Fullscreen } from './fullscreen';
import { Image } from './image';
import { Keyboard } from './keyboard';
import { LocalKeyboardButton } from './local-keyboard-button';
import { Mouse } from './mouse';
import { Collapse, Expand } from './operations';
import { Picoclaw } from './picoclaw';
import { Power } from './power';
import { Screen } from './screen';
import { Script } from './script';
import { Settings } from './settings';
import { Terminal } from './terminal';
import { Wol } from './wol';

export const Menu = () => {
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const isDesktopLayout = useIsDesktopLayout();

  const { t } = useTranslation();
  const role = useAtomValue(roleAtom);
  const canControl = roleAtLeast(role, 'operator');
  const isAdmin = roleAtLeast(role, 'admin');

  const menuDisabledItems = useAtomValue(menuDisabledItemsAtom);
  const isKeyboardLedStatusVisible = useAtomValue(keyboardLedStatusVisibleAtom);

  const {
    isInitialized,
    isMenuExpanded,
    isMenuHidden,
    handleHovered,
    handleMoved,
    setIsMenuExpanded
  } = useMenuVisibility();

  const menuBounds = useMenuBounds(nodeRef, isMenuExpanded);
  const showExpandedMenu = isDesktopLayout ? isMenuExpanded : true;
  const shouldAutoHide = isDesktopLayout && isMenuHidden;

  function onDragStop(_e: DraggableEvent, data: DraggableData) {
    if (!isDesktopLayout) return;
    if (data.x === 0 && data.y === 0) return;
    handleMoved();
  }

  function isEnabled(item: string) {
    return !menuDisabledItems.includes(item);
  }

  // what is on the bar for this role: a section with nothing in it has no divider either
  const showImage = canControl && isEnabled('image');
  const showTerminal = isAdmin && isEnabled('terminal');
  const showScript = isAdmin && isEnabled('script');
  const showWol = canControl && isEnabled('wol');
  const showPicoclaw = isAdmin && isEnabled('picoclaw');
  const showPower = canControl && isEnabled('power');
  const showTools = showImage || showTerminal || showScript || showWol;

  return (
    <Draggable
      nodeRef={nodeRef}
      bounds={menuBounds}
      disabled={!isDesktopLayout}
      handle="strong"
      positionOffset={{ x: '-50%', y: '0%' }}
      onStop={onDragStop}
    >
      <div
        ref={nodeRef}
        className={clsx(
          'fixed top-2.5 left-1/2 z-1000 transition-opacity duration-300',
          isInitialized ? 'opacity-100' : 'opacity-0'
        )}
        onMouseEnter={() => handleHovered(true)}
        onMouseLeave={() => handleHovered(false)}
        onBlur={() => handleHovered(false)}
      >
        {/* Trigger area for auto-show when hidden */}
        {isDesktopLayout && isMenuExpanded && (
          <div className="absolute top-[-10px] right-0 left-0 h-11.5 w-full bg-transparent" />
        )}

        {/* Menubar */}
        <div className="sticky top-2.5 flex w-full justify-center">
          <div className="relative">
            {/* Outside the scrolling bar, so it is not clipped */}
            {isDesktopLayout && isMenuExpanded && isKeyboardLedStatusVisible && (
              <div
                className={clsx(
                  'absolute inset-y-0 right-full mr-1 transition-all duration-300',
                  isMenuHidden ? 'pointer-events-none opacity-0' : 'opacity-100'
                )}
              >
                <KeyboardLedStatus />
              </div>
            )}
            <div
              className={clsx(
                'h-9 max-w-[calc(100vw-12px)] items-center overflow-x-auto rounded-sm bg-neutral-800/80 pr-2 pl-1 transition-all duration-300',
                showExpandedMenu ? 'flex' : 'hidden',
                shouldAutoHide ? 'translate-y-[-110%] opacity-80' : 'translate-y-0 opacity-100'
              )}
            >
              <strong className={isDesktopLayout ? '' : 'hidden'}>
                <div className="flex h-7.5 cursor-move items-center justify-center pl-1 text-neutral-500 select-none">
                  <GripVerticalIcon size={18} />
                </div>
              </strong>

              <div
                className="flex size-7.5 items-center justify-center select-none"
                title={HNANOKVM_NAME}
              >
                <img src={HNANOKVM_MARK_SRC} alt={HNANOKVM_SHORT_NAME} className="size-6" />
              </div>
              <Divider orientation="vertical" />

              {canControl ? (
                <>
                  <Screen />
                  <LocalKeyboardButton />
                  <Keyboard />
                  <Mouse />
                </>
              ) : (
                <span className="px-2 text-sm whitespace-nowrap text-neutral-400 select-none">
                  {t('menu.viewOnly')}
                </span>
              )}
              <Divider orientation="vertical" />

              {showTerminal && <Terminal />}
              {showImage && <Image />}
              {showScript && <Script />}
              {showWol && <Wol />}

              {showTools && <Divider orientation="vertical" />}

              {showPicoclaw && (
                <>
                  <Picoclaw />
                  <Divider orientation="vertical" />
                </>
              )}

              {showPower && (
                <>
                  <Power />
                  <Divider orientation="vertical" />
                </>
              )}

              <Settings />
              {isEnabled('fullscreen') && <Fullscreen />}
              {isDesktopLayout && isEnabled('collapse') && (
                <Collapse toggleMenu={setIsMenuExpanded} />
              )}
            </div>
          </div>
        </div>

        {/* Menubar expand button */}
        {isDesktopLayout && !isMenuExpanded && <Expand toggleMenu={setIsMenuExpanded} />}
      </div>
    </Draggable>
  );
};
