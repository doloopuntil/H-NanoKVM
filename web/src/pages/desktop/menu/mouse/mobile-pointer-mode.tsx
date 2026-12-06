import { TabletSmartphoneIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { useIsTouchLayout } from '@/hooks/useResponsiveLayout.ts';
import { MenuRow } from '@/components/menu-rows.tsx';

export const MobilePointerMode = () => {
  const { t } = useTranslation();
  const isTouchLayout = useIsTouchLayout();

  if (!isTouchLayout) {
    return null;
  }

  return (
    <MenuRow data-menu-keep-open plain active icon={<TabletSmartphoneIcon size={16} />}>
      <div>{t('mouse.mobile.touchSync')}</div>
      <div className="mt-0.5 text-xs leading-4 whitespace-normal text-neutral-500">
        {t('mouse.mobile.touchSyncDesc')}
      </div>
    </MenuRow>
  );
};
