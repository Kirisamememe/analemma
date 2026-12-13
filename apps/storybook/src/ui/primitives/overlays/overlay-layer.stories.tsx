import type { Meta, StoryObj } from "@storybook/react-vite";

import { OverlayLayer } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import { PageContainer } from "@/components/shell/ui/page-container";

const meta = {
  title: "primitives/OverlayLayer",
  component: OverlayLayer,
  args: {
    children: (
      <PageContainer width="narrow">
        <Text>ここにドロップ</Text>
      </PageContainer>
    ),
  },
} satisfies Meta<typeof OverlayLayer>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
