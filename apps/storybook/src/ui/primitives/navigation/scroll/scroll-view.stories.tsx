import type { Meta, StoryObj } from "@storybook/react-vite";

import { Cluster, Stack, Text } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { ScrollView } from "@analemma/ui/primitives/navigation/scroll/scroll-view";
import { SnapItem } from "@analemma/ui/primitives/navigation/scroll/snap-item";

const months = Array.from(
  { length: 12 },
  (_, index) => `${String(index + 1)}月の画像`,
);

const meta = {
  title: "primitives/ScrollView",
  component: ScrollView,
  parameters: { stage: "fill" },
  args: { label: "月ごとの画像", orientation: "horizontal", children: null },
} satisfies Meta<typeof ScrollView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {
  args: {
    children: (
      <Cluster gap={4}>
        {months.map((month) => (
          <Button key={month} size="sm">
            {month}
          </Button>
        ))}
      </Cluster>
    ),
  },
};

export const Vertical: Story = {
  args: {
    orientation: "vertical",
    maxHeight: 140,
    children: (
      <Stack gap={2}>
        {months.map((month) => (
          <Text key={month}>{month}</Text>
        ))}
      </Stack>
    ),
  },
};

export const Snap: Story = {
  args: {
    snap: true,
    children: (
      <Cluster gap={4} wrap={false}>
        {months.map((month) => (
          <SnapItem key={month}>
            <Button size="sm">{month}</Button>
          </SnapItem>
        ))}
      </Cluster>
    ),
  },
};

export const DialogInset: Story = {
  args: { ...Horizontal.args, inset: "modal" },
};

export const PopoverInset: Story = {
  args: { ...Vertical.args, inset: "popover" },
};

export const ListInset: Story = {
  args: { ...Vertical.args, inset: "list" },
};

export const Fits: Story = { args: { children: <Text>1月の画像</Text> } };
