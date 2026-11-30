import { type ReactNode, useState } from "react";

import { AppLogo } from "@analemma/ui/primitives/graphics";
import { NavDrawer } from "@analemma/ui/primitives/navigation";
import { tv } from "@analemma/ui/tv";

import { SideNavContent, type SideNavContentProps } from "./side-nav-content";

const sideNav = tv({
  slots: {
    sidebar: [
      "sticky top-0 h-dvh w-sidebar shrink-0 flex-col overflow-y-auto",
      "hidden md:flex",
    ],
    topBar: [
      "sticky top-0 z-sticky h-nav-bar shrink-0 items-center gap-2",
      "bg-surface-sunken px-3",
      "after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:separator-b",
      "flex md:hidden",
    ],
  },
});

const { sidebar, topBar } = sideNav();

/** ナビに渡す値。 */
type SideNavProps = Pick<SideNavContentProps, "label" | "groups" | "footer"> & {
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
}: SideNavProps): ReactNode => {
  const [isOpen, setIsOpen] = useState(false);

  const heading = (
    <p className="flex min-w-0 items-center">
      <AppLogo />
      <span className="sr-only">{appName}</span>
    </p>
  );

  return (
    <>
      <aside className={sidebar()}>
        <div className="flex h-nav-bar shrink-0 items-center px-4">
          {heading}
        </div>
        <SideNavContent footer={footer} groups={groups} label={label} />
      </aside>
      <header data-top-bar="" className={topBar()}>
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
      </header>
    </>
  );
};
