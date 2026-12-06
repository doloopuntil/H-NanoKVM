import { useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { useIsTouchLayout } from '@/hooks/useResponsiveLayout.ts';
import { PageHeaderSlotContext } from '@/components/page-header-slot.ts';
import { LoadBanner } from '@/components/settings-load-group.tsx';

type PageHeaderProps = {
  title: string;
  // what sits on the right of the title, such as a sub-navigation
  children?: ReactNode;
};

// The title of a Settings page, which stays in view while the page scrolls. The touch layout has
// none: the navigation above the page names it. The load banner of the page comes right below
// it, at the top of the scrolling content. The shadow has a negative spread, so it is as wide as
// the title block and fades out before its sides; it falls on the content under the header.
export const PageHeader = ({ title, children }: PageHeaderProps) => {
  const isTouchLayout = useIsTouchLayout();
  const slot = useContext(PageHeaderSlotContext);

  // the navigation on top of the touch layout already names the page
  if (isTouchLayout) {
    return <LoadBanner />;
  }

  return (
    <>
      {slot &&
        createPortal(
          <div className="relative z-10 mx-auto flex w-full max-w-2xl min-w-0 items-center justify-between gap-3 border-b border-white/6 pb-6 shadow-[0_20px_20px_-20px_rgba(0,0,0,0.5)]">
            <div className="shrink-0 text-base leading-7">{title}</div>
            {children && <div className="flex min-w-0 items-center justify-end">{children}</div>}
          </div>,
          slot
        )}

      <LoadBanner />
    </>
  );
};
