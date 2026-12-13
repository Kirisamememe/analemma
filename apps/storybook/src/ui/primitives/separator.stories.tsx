import type { Meta, StoryObj } from "@storybook/react-vite";

import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Separator } from "@analemma/ui/primitives/separator";

const meta = {
  title: "primitives/Separator",
  component: Separator,
  parameters: { stage: "fill" },
} satisfies Meta<typeof Separator>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Vertical: Story = {
  /** ボタンの並びを、短い縦の線で区切る見本。 */
  render: () => (
    <HStack align="stretch" gap={2}>
      <Button aria-label="編集する" icon="pencil" size="sm" tone="quiet" />
      <Button aria-label="固定する" icon="pin" size="sm" tone="quiet" />
      <Separator orientation="vertical" />
      <Button aria-label="削除する" icon="trash-2" size="sm" tone="quiet" />
    </HStack>
  ),
};
