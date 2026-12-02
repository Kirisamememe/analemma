import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";

import { Button } from "@analemma/ui/primitives/button";

import { UploadLeaveDialog } from "@/features/images/upload/upload-leave-dialog";
import { useTranslate } from "@/i18n/use-translate";

type LeaveImageUploadProps = {
  /** 「完了」で破棄する、追加できなかった画像の枚数。 */
  discarded?: number | undefined;
};

const LeaveImageUpload = ({ discarded }: LeaveImageUploadProps): ReactNode => {
  const t = useTranslate();
  const [isOpen, setOpen] = useState(true);

  const close = () => {
    setOpen(false);
  };

  return (
    <>
      <Button
        onPress={() => {
          setOpen(true);
        }}
      >
        {t(
          discarded === undefined ? "imageUpload.leave" : "imageUpload.finish",
        )}
      </Button>
      <UploadLeaveDialog
        leaving={{
          _tag: isOpen ? "Asking" : "Idle",
          stay: close,
          leave: close,
        }}
        discarded={discarded}
      />
    </>
  );
};

const meta = {
  title: "features/images/UploadLeaveDialog",
  component: LeaveImageUpload,
  parameters: { contentLang: null },
} satisfies Meta<typeof LeaveImageUpload>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Confirm: Story = {};

export const Discard: Story = { args: { discarded: 2 } };
