import type { Meta, StoryObj } from "@storybook/react-vite";

import { VStack } from "@analemma/ui/layout";

import { NavButton } from "@/components/shell/ui/nav/nav-button";
import { NavLink } from "@/components/shell/ui/nav/nav-link";
import { NavSurface } from "@/components/shell/ui/nav/nav-surface";

const meta = {
  title: "components/shell/NavItem",
  parameters: { stage: "fill" },
  decorators: [
    (Story) => (
      <NavSurface>
        <Story />
      </NavSurface>
    ),
  ],
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

export const Link: Story = {
  /** ナビのリンクの見本。 */
  render: () => (
    <NavLink href="/security" icon="shield-check" isCurrent={false}>
      セキュリティ
    </NavLink>
  ),
};

export const CurrentLink: Story = {
  /** 今いる画面のリンクの見本。 */
  render: () => (
    <NavLink href="/security" icon="shield-check" isCurrent>
      セキュリティ
    </NavLink>
  ),
};

export const Button: Story = {
  /** ナビのボタンの見本。 */
  render: () => <NavButton icon="log-out">ログアウト</NavButton>,
};

export const PendingButton: Story = {
  /** 送信中のボタンの見本。 */
  render: () => (
    <NavButton icon="log-out" pendingLabel="処理中" isPending>
      ログアウト
    </NavButton>
  ),
};

export const Comparison: Story = {
  /** ナビのリンクとボタンの見本。 */
  render: () => (
    <VStack gap={2}>
      <NavLink href="/" icon="house" isCurrent={false}>
        ダッシュボード
      </NavLink>
      <NavLink href="/security" icon="shield-check" isCurrent>
        セキュリティ
      </NavLink>
      <NavButton icon="log-out">ログアウト</NavButton>
      <NavButton icon="log-out" pendingLabel="処理中" isPending>
        ログアウト
      </NavButton>
    </VStack>
  ),
};
