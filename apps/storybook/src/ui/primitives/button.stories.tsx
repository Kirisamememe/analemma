import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";

import { Cluster, VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Text } from "@analemma/ui/typography";

const meta = {
  title: "primitives/Button",
  component: Button,
  args: { children: "保存する", onPress: fn<() => void>() },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

const LONG_LABEL =
  "枠の幅より長い文言。縮めないボタンは枠からはみ出し、縮めるボタンは枠に収まって、収まらない分を省略する";

export const Primary: Story = { args: { tone: "primary" } };

export const WithIcon: Story = {
  /** 文言だけのボタンと先頭アイコン付きのボタンの左右余白を見比べる見本。 */
  render: () => (
    <VStack align="start" gap={3}>
      <Cluster align="center" gap={3}>
        <Button tone="primary" icon="plus">
          画像を追加
        </Button>
        <Button tone="primary" icon="plus">
          記事を書く
        </Button>
        <Button tone="primary">保存する</Button>
      </Cluster>
      <Cluster align="center" gap={3}>
        <Button size="sm" icon="plus">
          タグを追加
        </Button>
        <Button size="sm">保存する</Button>
      </Cluster>
    </VStack>
  ),
};

export const Secondary: Story = { args: { tone: "secondary" } };

export const MutedIcon: Story = {
  args: {
    tone: "muted",
    size: "sm",
    children: undefined,
    icon: "funnel-x",
    "aria-label": "絞り込みを解除",
  },
};

export const Quiet: Story = { args: { tone: "quiet" } };

export const Danger: Story = { args: { tone: "danger", children: "削除する" } };

export const Small: Story = { args: { size: "sm" } };

export const IconOnly: Story = {
  args: { children: undefined, icon: "trash-2", "aria-label": "削除する" },
};

export const Round: Story = {
  args: {
    children: undefined,
    icon: "x",
    "aria-label": "閉じる",
    rounded: "full",
    size: "sm",
    tone: "quiet",
  },
};

export const IconOnlySmall: Story = {
  args: {
    children: undefined,
    icon: "trash-2",
    "aria-label": "削除する",
    size: "sm",
  },
};

export const BoldIcon: Story = {
  name: "Bold Icon (1.5px)",
  args: {
    children: undefined,
    icon: "arrow-up",
    iconWeight: "bold",
    "aria-label": "上へ",
    tone: "quiet",
    size: "sm",
  },
};

export const InsetCorner: Story = {
  args: {
    children: undefined,
    icon: "trash-2",
    iconWeight: "bold",
    "aria-label": "削除",
    tone: "quiet",
    size: "sm",
    rounded: "xs",
  },
};

export const Pending: Story = {
  args: { tone: "primary", isPending: true, pendingLabel: "処理中" },
};

export const Disabled: Story = { args: { tone: "primary", isDisabled: true } };

export const DangerPending: Story = {
  args: {
    tone: "danger",
    children: "削除する",
    isPending: true,
    pendingLabel: "処理中",
  },
};

export const PendingWidth: Story = {
  /** 送信中でないボタン(上)と送信中のボタン(下)を縦に並べ、幅を見比べる見本。 */
  render: () => (
    <Cluster align="start" gap={6}>
      <VStack align="start" gap={2}>
        <Button tone="primary">保存する</Button>
        <Button pendingLabel="処理中" isPending tone="primary">
          保存する
        </Button>
      </VStack>
      <VStack align="start" gap={2}>
        <Button>保存する</Button>
        <Button pendingLabel="処理中" isPending>
          保存する
        </Button>
      </VStack>
      <VStack align="start" gap={2}>
        <Button tone="danger">削除する</Button>
        <Button pendingLabel="処理中" isPending tone="danger">
          削除する
        </Button>
      </VStack>
      <VStack align="start" gap={2}>
        <Button size="sm">保存する</Button>
        <Button pendingLabel="処理中" isPending size="sm">
          保存する
        </Button>
      </VStack>
      <VStack align="start" gap={2}>
        <Button>
          <Icon name="trash-2" />
          削除する
        </Button>
        <Button pendingLabel="処理中" isPending>
          <Icon name="trash-2" />
          削除する
        </Button>
      </VStack>
      <VStack align="start" gap={2}>
        <Button aria-label="削除する" icon="trash-2" />
        <Button
          aria-label="削除する"
          icon="trash-2"
          pendingLabel="処理中"
          isPending
        />
      </VStack>
      <VStack align="start" gap={2}>
        <Button aria-label="削除する" icon="trash-2" size="sm" />
        <Button
          aria-label="削除する"
          icon="trash-2"
          pendingLabel="処理中"
          isPending
          size="sm"
        />
      </VStack>
    </Cluster>
  ),
};

export const ShrinkWidth: Story = {
  parameters: { stage: "fill" },
  /** 縮めないボタン(上)と縮めるボタン(下)を、決めた幅の枠の中で見比べる見本。 */
  render: () => (
    <VStack gap={2}>
      <Cluster wrap={false}>
        <Button size="sm">
          <Text as="span" truncate>
            {LONG_LABEL}
          </Text>
        </Button>
      </Cluster>
      <Cluster wrap={false}>
        <Button shrink size="sm">
          <Text as="span" truncate>
            {LONG_LABEL}
          </Text>
        </Button>
      </Cluster>
    </VStack>
  ),
};

const createAction = (size: "row" | "card", label: string): Story => ({
  /** 一覧の先頭の追加ボタン。 */
  render: () => (
    <Button size={size} tone="dashed" onPress={fn<() => void>()}>
      <Icon name="plus" />
      {label}
    </Button>
  ),
});

export const CreateRow = createAction("row", "トークンを発行");
export const CreateCard = createAction("card", "新しいページモジュール");

export const OptionItem: Story = {
  /** Popover の一覧の行にそろえた操作のボタン(有効と無効を見比べる)。 */
  render: () => (
    <VStack gap={1}>
      <Button rounded="xs" size="item" tone="option" onPress={fn<() => void>()}>
        <Icon name="funnel-x" />
        絞り込みを解除
      </Button>
      <Button
        isDisabled
        rounded="xs"
        size="item"
        tone="option"
        onPress={fn<() => void>()}
      >
        <Icon name="funnel-x" />
        絞り込みを解除
      </Button>
    </VStack>
  ),
};
