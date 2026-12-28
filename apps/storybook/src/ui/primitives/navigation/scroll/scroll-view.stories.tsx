import type { Meta, StoryObj } from "@storybook/react-vite";

import { HStack, VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { ScrollView } from "@analemma/ui/primitives/navigation/scroll/scroll-view";
import { SnapItem } from "@analemma/ui/primitives/navigation/scroll/snap-item";
import { Text } from "@analemma/ui/typography";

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

export const Horizontal = {
  args: {
    children: (
      <HStack gap={4}>
        {months.map((month) => (
          <Button key={month} size="sm">
            {month}
          </Button>
        ))}
      </HStack>
    ),
  },
} satisfies Story;

export const Vertical = {
  args: {
    orientation: "vertical",
    maxHeight: 140,
    children: (
      <VStack gap={2}>
        {months.map((month) => (
          <Text key={month}>{month}</Text>
        ))}
      </VStack>
    ),
  },
} satisfies Story;

export const Snap = {
  args: {
    snap: true,
    children: (
      <HStack gap={4} wrap={false}>
        {months.map((month) => (
          <SnapItem key={month}>
            <Button size="sm">{month}</Button>
          </SnapItem>
        ))}
      </HStack>
    ),
  },
} satisfies Story;

export const HorizontalPanel: Story = {
  args: { ...Horizontal.args, inset: "panel" },
};

export const SnapPanel: Story = {
  args: { ...Snap.args, inset: "panel" },
};

export const VerticalPanel: Story = {
  args: { ...Vertical.args, inset: "panel" },
};

export const Overlay: Story = {
  args: { ...Vertical.args, scrollbar: "overlay" },
};

export const OverlayWithHorizontalInset: Story = {
  args: { ...Vertical.args, scrollbar: "overlay", inset: "horizontal" },
};

export const OverlayWithInsetAround: Story = {
  args: { ...Vertical.args, scrollbar: "overlay", inset: "around" },
};

export const Fits: Story = { args: { children: <Text>1月の画像</Text> } };
