import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";

import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog, Popover } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

const PopoverWithDialog = (): ReactNode => {
  const [isDialogOpen, setIsDialogOpen] = useState(true);

  return (
    <>
      <Popover
        defaultOpen
        label="詳細のパネル"
        trigger={<Button size="sm">パネルを開く</Button>}
      >
        <VStack gap={2}>
          <Text>Dialog を開いている間も、パネルは開いたままにする。</Text>
          <Button
            onPress={() => {
              setIsDialogOpen(true);
            }}
          >
            Dialog を開く
          </Button>
        </VStack>
      </Popover>
      <Dialog
        isOpen={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        title="パネルの上に出る Dialog"
      >
        <Text>Dialog は、開いたままのパネルより上に出る。</Text>
      </Dialog>
    </>
  );
};

const meta = {
  title: "primitives/Popover",
  component: Popover,
  args: {
    label: "詳細のパネル",
    trigger: <Button size="sm">パネルを開く</Button>,
    children: (
      <VStack gap={2}>
        <Text variant="label">パネルの見出し</Text>
        <Text tone="muted" variant="caption">
          トリガーを押すと開く、汎用的なパネルの中身。
        </Text>
      </VStack>
    ),
  },
} satisfies Meta<typeof Popover>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {};

export const Open: Story = { args: { defaultOpen: true } };

export const WithDialog: Story = {
  /** 開いたままの Popover の上に、Dialog を重ねる。 */
  render: () => <PopoverWithDialog />,
};
