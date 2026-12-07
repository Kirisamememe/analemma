import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactElement } from "react";
import { useArgs } from "storybook/preview-api";
import { fn } from "storybook/test";

import { ConstrainedBox } from "@analemma/ui/layout";
import {
  NavDrawer,
  type NavDrawerProps,
} from "@analemma/ui/primitives/navigation/nav-drawer";
import { Text } from "@analemma/ui/typography";

import { AppLogo } from "@/components/shell/ui/app-logo";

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
      <ConstrainedBox width="sm">
        <Text>ナビの中身の見本です。</Text>
      </ConstrainedBox>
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
