import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "@analemma/ui/primitives/button";
import { Tooltip } from "@analemma/ui/primitives/overlays";

const meta = {
  title: "primitives/Tooltip",
  component: Tooltip,
  args: {
    label: "再アップロード",
    children: (
      <Button aria-label="morning-lake.jpg を再アップロード" icon="rotate-cw" />
    ),
  },
} satisfies Meta<typeof Tooltip>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
