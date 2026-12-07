import type { Meta, StoryObj } from "@storybook/react-vite";

import { VStack } from "@analemma/ui/layout";
import { Label, TextInput } from "@analemma/ui/primitives/form-fields";

const meta = {
  title: "primitives/Label",
  component: Label,
  parameters: { stage: "fill" },
  args: {
    children: "タイトル",
  },
} satisfies Meta<typeof Label>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithInput: Story = {
  /** 入力欄と結び付けたラベルを描く。 */
  render: () => (
    <VStack gap={1.5}>
      <Label htmlFor="label-story-input">タイトル</Label>
      <TextInput id="label-story-input" placeholder="記事のタイトル" />
    </VStack>
  ),
};

export const Muted: Story = {
  args: {
    variant: "caption",
    tone: "muted",
    children: "補足ラベル",
  },
};
