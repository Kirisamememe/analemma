import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";

import { Button } from "@analemma/ui/primitives/button";

import { UnpinBlockedDialog } from "@/features/tags/dialogs/unpin-blocked-dialog";
import { useTranslate } from "@/i18n/use-translate";

type UnpinBlockedPreviewProps = {
  /** 固定を外せないタグの名前。 */
  name: string;
};

const UnpinBlockedPreview = ({ name }: UnpinBlockedPreviewProps): ReactNode => {
  const t = useTranslate();
  const [isOpen, setOpen] = useState(true);

  return (
    <>
      <Button
        onPress={() => {
          setOpen(true);
        }}
      >
        {t("tagManager.unpinTag", { name })}
      </Button>
      <UnpinBlockedDialog
        isOpen={isOpen}
        name={name}
        onClose={() => {
          setOpen(false);
        }}
      />
    </>
  );
};

const meta = {
  title: "features/tags/UnpinBlockedDialog",
  component: UnpinBlockedPreview,
  args: { name: "山" },
  parameters: { contentLang: null },
} satisfies Meta<typeof UnpinBlockedPreview>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const LongName: Story = {
  args: {
    name: "とても長い名前の固定タグがページモジュールのコレクション条件に使われている例",
  },
};
