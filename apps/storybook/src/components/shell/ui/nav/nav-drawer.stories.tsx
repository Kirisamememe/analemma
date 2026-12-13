import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactElement } from "react";
import { useArgs } from "storybook/preview-api";
import { fn } from "storybook/test";

import { Text } from "@analemma/ui/typography";

import { AppLogo } from "@/components/shell/ui/app-logo";
import {
  NavDrawer,
  type NavDrawerProps,
} from "@/components/shell/ui/nav/nav-drawer";
import { PageContainer } from "@/components/shell/ui/page-container";

const DrawerPreview = ({
  onOpenChange,
  label,
  openLabel,
  closeLabel,
  heading,
  children,
  isOpen,
  isPending = false,
}: NavDrawerProps): ReactElement => {
  const [, updateArgs] = useArgs<NavDrawerProps>();

  return (
    <NavDrawer
      label={label}
      openLabel={openLabel}
      closeLabel={closeLabel}
      heading={heading}
      isOpen={isOpen}
      isPending={isPending}
      onOpenChange={(open) => {
        onOpenChange(open);
        updateArgs({ isOpen: open });
      }}
    >
      {children}
    </NavDrawer>
  );
};

const meta = {
  title: "components/shell/NavDrawer",
  component: NavDrawer,
  args: {
    label: "ナビ",
    openLabel: "ナビを開く",
    closeLabel: "ナビを閉じる",
    heading: <AppLogo />,
    children: (
      <PageContainer width="narrow">
        <Text>ナビの中身の見本です。</Text>
      </PageContainer>
    ),
    onOpenChange: fn<NavDrawerProps["onOpenChange"]>(),
  },
  render: DrawerPreview,
} satisfies Meta<typeof NavDrawer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Open: Story = {
  args: { isOpen: true },
};

export const Pending: Story = { args: { isOpen: true, isPending: true } };
