import { type ReactNode, useState } from "react";

import { Cluster, Stack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { NavDrawer } from "@analemma/ui/primitives/navigation";
import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";

import { AppLogo } from "./app-logo";
import { SideNavContent, type SideNavContentProps } from "./side-nav-content";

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
    <p className="inline-flex min-w-0 items-center">
      <AppLogo />
      <VisuallyHidden>{appName}</VisuallyHidden>
    </p>
  );

  return (
    <>
      <Stack
        as="aside"
        className={[
          "sticky top-0 h-dvh w-sidebar shrink-0 overflow-y-auto",
          "max-md:hidden",
        ]}
        gap={0}
      >
        <Cluster className="h-nav-bar shrink-0 px-4" gap={0} wrap={false}>
          {heading}
        </Cluster>
        <SideNavContent footer={footer} groups={groups} label={label} />
      </Stack>
      <header
        data-top-bar=""
        className={merge(
          "sticky top-0 z-sticky shrink-0 bg-surface-sunken md:hidden",
          "after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:separator-b",
        )}
      >
        <Cluster className="h-nav-bar px-3" gap={2} wrap={false}>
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
        </Cluster>
      </header>
    </>
  );
};
