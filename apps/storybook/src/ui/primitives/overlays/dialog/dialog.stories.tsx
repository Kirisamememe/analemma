import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";

import { Cluster } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

/** `DeleteDialog` に渡す値。 */
type DeleteDialogProps = {
  /** 削除するパスキーの名前。 */
  name: string;
  /** 送信中か。 */
  isPending: boolean;
  /** backdrop の押下で閉じるか。 */
  isDismissable: boolean;
};

const DeleteDialog = ({
  name,
  isPending,
  isDismissable,
}: DeleteDialogProps): ReactNode => {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <>
      <Button
        onPress={() => {
          setIsOpen(true);
        }}
      >
        Dialog を開く
      </Button>
      <Dialog
        isDismissable={isDismissable}
        isOpen={isOpen}
        isPending={isPending}
        onOpenChange={setIsOpen}
        title={`「${name}」を削除しますか?`}
      >
        <Text>
          登録済みのパスキーで本人確認をしてから削除します。ほかのブラウザからはログアウトします。
        </Text>
        <Cluster gap={2} justify="end">
          <Button
            isDisabled={isPending}
            onPress={() => {
              setIsOpen(false);
            }}
          >
            キャンセル
          </Button>
          <Button pendingLabel="処理中" isPending={isPending} tone="danger">
            削除
          </Button>
        </Cluster>
      </Dialog>
    </>
  );
};

const meta = {
  title: "primitives/Dialog",
  component: DeleteDialog,
  args: { name: "MacBook Air", isPending: false, isDismissable: true },
} satisfies Meta<typeof DeleteDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Pending: Story = { args: { isPending: true } };

export const NotDismissable: Story = { args: { isDismissable: false } };

export const LongName: Story = {
  args: {
    name: "passkey-0123456789abcdefghijklmnopqrstuvwxyz0123456789abcdefghijkl",
  },
};
