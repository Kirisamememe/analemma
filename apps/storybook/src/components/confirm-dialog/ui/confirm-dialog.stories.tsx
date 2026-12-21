import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";

import { Button } from "@analemma/ui/primitives/button";

import { ConfirmDialog } from "@/components/confirm-dialog/ui/confirm-dialog";

/** `OpenConfirmDialog` に渡す値。 */
type OpenConfirmDialogProps = {
  /** 何を確かめるかを伝える見出し。 */
  title: string;
  /** 確定すると何が起きるかの説明。 */
  description?: string | undefined;
  /** 確定のボタンの文言。 */
  confirmLabel: string;
  /** 確定のボタンの見た目の用途。 */
  confirmTone?: "danger" | "primary" | "secondary" | undefined;
  /** やめるボタンの文言。 */
  cancelLabel?: string | undefined;
  /** 確定を送っているか。 */
  isPending?: boolean | undefined;
  /** 確定のボタンを押せないか。 */
  isConfirmDisabled?: boolean | undefined;
};

const OpenConfirmDialog = ({
  title,
  description,
  confirmLabel,
  confirmTone,
  cancelLabel,
  isPending,
  isConfirmDisabled,
}: OpenConfirmDialogProps): ReactNode => {
  const [isOpen, setIsOpen] = useState(true);

  const close = (): void => {
    setIsOpen(false);
  };

  return (
    <>
      <Button
        onPress={() => {
          setIsOpen(true);
        }}
      >
        Dialog を開く
      </Button>
      <ConfirmDialog
        cancelLabel={cancelLabel}
        confirmLabel={confirmLabel}
        confirmTone={confirmTone}
        description={description}
        isConfirmDisabled={isConfirmDisabled}
        isOpen={isOpen}
        isPending={isPending}
        onCancel={close}
        onConfirm={close}
        title={title}
      />
    </>
  );
};

const meta = {
  title: "components/confirm-dialog/ConfirmDialog",
  component: OpenConfirmDialog,
  args: {
    title: "「本番のデプロイ」を取り消しますか?",
    description:
      "このトークンを使うデプロイは、種類の定義を送れなくなります。取り消したトークンは元に戻せません。",
    confirmLabel: "取り消す",
  },
} satisfies Meta<typeof OpenConfirmDialog>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Danger: Story = {};

export const Pending: Story = { args: { isPending: true } };

export const ConfirmDisabled: Story = { args: { isConfirmDisabled: true } };

export const WithoutDescription: Story = {
  args: {
    title: "「夕暮れの稜線」を非公開にしますか？",
    description: undefined,
    confirmLabel: "非公開にする",
    confirmTone: "primary",
  },
};

export const Leave: Story = {
  args: {
    title: "保存していない変更があります",
    description: "この画面を離れると、保存していない変更は失われます。",
    confirmLabel: "変更を破棄",
    cancelLabel: "編集を続ける",
  },
};

export const LeaveWhileSaving: Story = {
  args: {
    title: "画像を保存しています",
    description:
      "画面を離れても保存は続きます。保存に失敗した場合、入力した内容は失われます。",
    confirmLabel: "画面を離れる",
    confirmTone: "secondary",
    cancelLabel: "保存の結果を待つ",
  },
};
