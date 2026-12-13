import type { Meta, StoryObj } from "@storybook/react-vite";

import { VStack } from "@analemma/ui/layout";
import {
  Fieldset,
  Legend,
  TextField,
} from "@analemma/ui/primitives/form-fields";

const content = (
  <>
    <Legend>公開設定</Legend>
    <VStack gap={3}>
      <TextField label="スラッグ" name="slug" defaultValue="hello-world" />
    </VStack>
  </>
);

const meta = {
  title: "primitives/Fieldset",
  component: Fieldset,
  parameters: { stage: "fill" },
  args: {
    children: content,
  },
} satisfies Meta<typeof Fieldset>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = {
  args: {
    isDisabled: true,
  },
};
