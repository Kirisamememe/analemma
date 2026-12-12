import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";
import { expect, waitFor, within } from "storybook/test";

import { Center, VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { SheetFrame } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

/** シートの見本に渡す値。 */
type Props = {
  /** シートを引き出す端。 */
  position: "start" | "end";
  /** 外の操作で閉じるのを止めるか。 */
  isLocked: boolean;
};

const FramePreview = ({ position, isLocked }: Props): ReactNode => {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <>
      <Button
        onPress={() => {
          setIsOpen(true);
        }}
      >
        詳細を開く
      </Button>
      <SheetFrame
        aria-label="詳細"
        isLocked={isLocked}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        position={position}
      >
        <Center className="grow">
          <VStack align="center" gap={4}>
            <Text>シートの中身</Text>
            <Button
              onPress={() => {
                setIsOpen(false);
              }}
            >
              閉じる
            </Button>
          </VStack>
        </Center>
      </SheetFrame>
    </>
  );
};

const meta = {
  title: "primitives/SheetFrame",
  component: FramePreview,
  args: { position: "end", isLocked: false },
} satisfies Meta<typeof FramePreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Start: Story = {
  args: { position: "start" },
  /** シートが滑り込んだ後の位置を、ブラウザ上で確かめる。 */
  play: async ({ canvasElement }) => {
    const dialog = await within(canvasElement.ownerDocument.body).findByRole(
      "dialog",
      { name: "詳細" },
    );

    await waitFor(() =>
      expect(dialog.getBoundingClientRect().left).toBeCloseTo(0),
    );
  },
};

export const Locked: Story = { args: { isLocked: true } };
