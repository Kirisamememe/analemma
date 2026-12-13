import type { Meta, StoryObj } from "@storybook/react-vite";

import { Grid } from "@analemma/ui/layout";
import { Badge } from "@analemma/ui/primitives/badge";

const meta = {
  title: "layout/Grid",
  component: Grid,
  args: {
    gap: 3,
    children: (
      <>
        <Badge tone="neutral">項目 1</Badge>
        <Badge tone="info">項目 2</Badge>
        <Badge tone="success">項目 3</Badge>
      </>
    ),
  },
} satisfies Meta<typeof Grid>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
