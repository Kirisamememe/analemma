import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactElement } from "react";
import { useArgs } from "storybook/preview-api";
import { fn } from "storybook/test";

import {
  NavDrawer,
  type NavDrawerProps,
} from "@analemma/ui/primitives/navigation/nav-drawer";
import { Text } from "@analemma/ui/typography";

import { AppLogo } from "@/components/shell/ui/app-logo";
import { PageContainer } from "@/components/shell/ui/page-container";

const DrawerPreview = ({
  label,
  openLabel,
  closeLabel,
  heading,
  children,
  isOpen,
  onOpenChange,
}: NavDrawerProps): ReactElement => {
  const [, updateArgs] = useArgs<NavDrawerProps>();

  return (
    <NavDrawer
      closeLabel={closeLabel}
      openLabel={openLabel}
      heading={heading}
      isOpen={isOpen}
      label={label}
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
  title: "primitives/NavDrawer",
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
