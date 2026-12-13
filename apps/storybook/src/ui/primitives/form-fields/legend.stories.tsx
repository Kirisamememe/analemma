import type { Meta, StoryObj } from "@storybook/react-vite";

import { Fieldset, Legend } from "@analemma/ui/primitives/form-fields";

const meta = {
  title: "primitives/Legend",
  component: Legend,
  parameters: { stage: "fill" },
  decorators: [
    (Story) => (
      <Fieldset>
        <Story />
      </Fieldset>
    ),
  ],
  args: {
    children: "画像の設定",
  },
} satisfies Meta<typeof Legend>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Section: Story = {
  args: {
    variant: "section",
    children: "基本情報",
  },
};

export const Danger: Story = {
  args: {
    tone: "danger",
    children: "必須のまとまり",
  },
};
