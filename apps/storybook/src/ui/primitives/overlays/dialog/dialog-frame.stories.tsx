import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";

import { VStack } from "@analemma/ui/layout";
import { DialogFrame, DialogTitle } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

/** `OpenDialogFrame` に渡す値。 */
type OpenDialogFrameProps = {
  /** パネルの最大幅。 */
  size: "sm" | "md";
  /** 見出しの文言。 */
  title: string;
};

const OpenDialogFrame = ({ size, title }: OpenDialogFrameProps): ReactNode => {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <DialogFrame isOpen={isOpen} onOpenChange={setIsOpen} size={size}>
      <VStack gap={3}>
        <DialogTitle>{title}</DialogTitle>
        <Text tone="muted">自由なレイアウトで中身を組む Dialog の枠。</Text>
      </VStack>
    </DialogFrame>
  );
};

const meta = {
  title: "primitives/DialogFrame",
  component: OpenDialogFrame,
  args: { size: "md", title: "確認" },
} satisfies Meta<typeof OpenDialogFrame>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Small: Story = {
  args: { size: "sm", title: "小さい枠" },
};
