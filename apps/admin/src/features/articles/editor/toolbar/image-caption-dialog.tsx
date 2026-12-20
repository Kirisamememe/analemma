import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog } from "@analemma/ui/primitives/overlays";

import { useAppForm } from "@/components/forms";
import { useTranslate } from "@/i18n/use-translate";

/** 画像のキャプションを受け取る Dialog に渡す値。 */
type Props = {
  /** 開いているか。 */
  isOpen: boolean;
  /** 入れたキャプションを受け取る。 */
  onInsert: (caption: string) => void;
  /** Dialog を閉じる。 */
  onClose: () => void;
};

/** 選んだ画像に添えるキャプションを受け取る Dialog。 */
export const ImageCaptionDialog = ({
  isOpen,
  onInsert,
  onClose,
}: Props): ReactNode => {
  const t = useTranslate();

  const form = useAppForm({
    defaultValues: { caption: "" },
    onSubmit: ({ value }) => {
      onInsert(value.caption);
    },
  });

  return (
    <Dialog
      isOpen={isOpen}
      title={t("articles.editor.image.title")}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <form.AppForm>
        <form.Form>
          <form.AppField name="caption">
            {(field) => (
              <field.TextField
                autoFocus
                autoComplete="off"
                description={t("articles.editor.image.captionHint")}
                label={t("articles.editor.image.caption")}
              />
            )}
          </form.AppField>
          <HStack gap={2} justify="end">
            <Button onPress={onClose}>
              {t("articles.editor.image.cancel")}
            </Button>
            <Button tone="primary" type="submit">
              {t("articles.editor.image.insert")}
            </Button>
          </HStack>
        </form.Form>
      </form.AppForm>
    </Dialog>
  );
};
