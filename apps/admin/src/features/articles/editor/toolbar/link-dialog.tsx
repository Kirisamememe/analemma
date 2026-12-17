import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog } from "@analemma/ui/primitives/overlays";

import { checkAfterSubmit, useAppForm } from "@/components/forms";
import type { LinkInput } from "@/features/articles/editor/logic/body-editor";
import { checkLinkUrl } from "@/features/articles/editor/logic/link-input";
import { useTranslate } from "@/i18n/use-translate";

/** リンクを差し込む Dialog に渡す値。 */
type Props = {
  /** 開いているか。 */
  isOpen: boolean;
  /** 最初に入れておくリンクの文字。 */
  initialText: string;
  /** 入れたリンクを受け取る。 */
  onInsert: (link: LinkInput) => void;
  /** Dialog を閉じる。 */
  onClose: () => void;
};

/** 選んだ文字をリンクにするか、カーソルの位置にリンクを差し込む Dialog。 */
export const LinkDialog = ({
  isOpen,
  initialText,
  onInsert,
  onClose,
}: Props): ReactNode => {
  const t = useTranslate();

  const form = useAppForm({
    canSubmitWhenInvalid: true,
    defaultValues: { text: initialText, url: "" },
    onSubmit: ({ value }) => {
      onInsert({ text: value.text, url: value.url.trim() });
    },
  });

  return (
    <Dialog
      isOpen={isOpen}
      title={t("articles.editor.link.title")}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <form.AppForm>
        <form.Form>
          <form.AppField name="text">
            {(field) => (
              <field.TextField
                autoFocus={initialText === ""}
                autoComplete="off"
                label={t("articles.editor.link.text")}
              />
            )}
          </form.AppField>
          <form.AppField
            name="url"
            validators={{
              onChange: checkAfterSubmit((value: string) => {
                const problem = checkLinkUrl(value);

                return problem === undefined ? undefined : t(problem);
              }),
            }}
          >
            {(field) => (
              <field.TextField
                autoFocus={initialText !== ""}
                autoComplete="off"
                isRequired
                label={t("articles.editor.link.url")}
              />
            )}
          </form.AppField>
          <HStack gap={2} justify="end">
            <Button onPress={onClose}>
              {t("articles.editor.link.cancel")}
            </Button>
            <Button tone="primary" type="submit">
              {t("articles.editor.link.insert")}
            </Button>
          </HStack>
        </form.Form>
      </form.AppForm>
    </Dialog>
  );
};
