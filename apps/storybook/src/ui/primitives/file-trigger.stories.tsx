import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "@analemma/ui/primitives/button";
import { FileTrigger } from "@analemma/ui/primitives/file-trigger";

const meta = {
  title: "primitives/FileTrigger",
  component: FileTrigger,
  args: {
    acceptedFileTypes: ["image/jpeg", "image/png"],
    allowsMultiple: true,
    onSelect: () => {},
    children: <Button>ファイルを選ぶ</Button>,
  },
} satisfies Meta<typeof FileTrigger>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
