import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";

import { VStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { TextArea, TextField } from "@analemma/ui/primitives/form-fields";
import { Sheet } from "@analemma/ui/primitives/overlays";

/** `InfoSheet` に渡す値。 */
type InfoSheetProps = {
  /** 中身を見出しの下でスクロールさせるほど、欄を足すか。 */
  isLong: boolean;
};

const InfoSheet = ({ isLong }: InfoSheetProps): ReactNode => {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <>
      <Button
        onPress={() => {
          setIsOpen(true);
        }}
      >
        記事情報
      </Button>
      <Sheet
        closeLabel="記事情報を閉じる"
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        title="記事情報"
      >
        <VStack gap={6}>
          <TextField defaultValue="冬の朝" label="タイトル" name="title" />
          <TextField defaultValue="winter-morning" label="slug" name="slug" />
          <TextArea
            defaultValue="霜の降りた朝に、川沿いを歩いた記録。"
            label="概要"
            name="summary"
          />
          {isLong &&
            ["メモ", "下書きの覚え書き", "参考にした文献"].map((label) => (
              <TextArea key={label} label={label} name={label} />
            ))}
        </VStack>
      </Sheet>
    </>
  );
};

const meta = {
  title: "primitives/Sheet",
  component: InfoSheet,
  args: { isLong: false },
} satisfies Meta<typeof InfoSheet>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Scrolled: Story = { args: { isLong: true } };
