import { type ReactNode, useState } from "react";

import { HStack } from "@analemma/ui/layout";
import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";

import { AppLogo } from "./app-logo";
import { NavDrawer } from "./nav/nav-drawer";
import { NavSurface } from "./nav/nav-surface";
import { SideNavContent, type SideNavContentProps } from "./side-nav-content";

/** ナビに渡す値。 */
type Props = Pick<SideNavContentProps, "label" | "groups" | "footer"> & {
  /** ロゴの代わりに読み上げる、アプリの名前。 */
  appName: string;
  /** drawer の Dialog の名前。 */
  drawerLabel: string;
  /** drawer を開くボタンの、アクセシブルな名前。 */
  drawerOpenLabel: string;
  /** drawer を閉じるボタンの、アクセシブルな名前。 */
  drawerCloseLabel: string;
  /** drawer の操作を送信中か。 */
  isDrawerPending?: boolean;
};

/** 広い画面に置くナビと、狭い画面で引き出すナビ。 */
export const SideNav = ({
  appName,
  label,
  drawerLabel,
  drawerOpenLabel,
  drawerCloseLabel,
  isDrawerPending = false,
  groups,
  footer,
}: Props): ReactNode => {
  const [isOpen, setIsOpen] = useState(false);

  const heading = (
    <p className="inline-flex items-center">
      <AppLogo />
      <VisuallyHidden>{appName}</VisuallyHidden>
    </p>
  );

  return (
    <>
      <aside className="sticky top-0 z-sticky hidden h-dvh w-60 shrink-0 sm:block">
        <NavSurface
          className="h-full"
          contentClassName="h-full overflow-y-auto"
        >
          <HStack className="h-14 shrink-0 px-4" gap={0} wrap={false}>
            {heading}
          </HStack>
          <SideNavContent footer={footer} groups={groups} label={label} />
        </NavSurface>
      </aside>
      <header
        data-top-bar=""
        className="sticky top-0 z-sticky shrink-0 sm:hidden"
      >
        <NavSurface>
          <HStack className="h-14 px-3" gap={2} wrap={false}>
            <NavDrawer
              heading={heading}
              isOpen={isOpen}
              isPending={isDrawerPending}
              closeLabel={drawerCloseLabel}
              label={drawerLabel}
              onOpenChange={setIsOpen}
              openLabel={drawerOpenLabel}
            >
              <SideNavContent
                footer={footer}
                groups={groups}
                label={label}
                onPress={() => {
                  setIsOpen(false);
                }}
              />
            </NavDrawer>
            {heading}
          </HStack>
        </NavSurface>
      </header>
    </>
  );
};
