import type { Meta, StoryObj } from "@storybook/react-vite";

import { Text } from "@analemma/ui/layout/text";
import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";

const meta = {
  title: "primitives/VisuallyHidden",
  component: VisuallyHidden,
  args: { children: "(読み上げだけが読む文字)" },
} satisfies Meta<typeof VisuallyHidden>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InText: Story = {
  /** 見える文字の後に、読み上げだけが読む文字を続ける見本。 */
  render: ({ children }) => (
    <Text>
      画像を見る
      <VisuallyHidden>{children}</VisuallyHidden>
    </Text>
  ),
};
