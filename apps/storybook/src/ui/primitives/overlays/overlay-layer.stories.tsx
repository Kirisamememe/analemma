import type { Meta, StoryObj } from "@storybook/react-vite";

import { ConstrainedBox } from "@analemma/ui/layout";
import { OverlayLayer } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

const meta = {
  title: "primitives/OverlayLayer",
  component: OverlayLayer,
  args: {
    children: (
      <ConstrainedBox width="sm">
        <Text>ここにドロップ</Text>
      </ConstrainedBox>
    ),
  },
} satisfies Meta<typeof OverlayLayer>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
