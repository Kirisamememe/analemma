import type { Meta, StoryObj } from "@storybook/react-vite";

import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";
import { Text } from "@analemma/ui/typography";

const meta = {
  title: "primitives/VisuallyHidden",
  component: VisuallyHidden,
  args: { children: "(スクリーンリーダーだけが読み上げる文字)" },
} satisfies Meta<typeof VisuallyHidden>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InText: Story = {
  /** 見える文字の後に、スクリーンリーダーだけが読み上げる文字を続ける見本。 */
  render: ({ children }) => (
    <Text>
      画像を見る
      <VisuallyHidden>{children}</VisuallyHidden>
    </Text>
  ),
};
