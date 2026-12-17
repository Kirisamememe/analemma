import { type ReactNode, useId } from "react";

import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import { useTranslate } from "@/i18n/use-translate";

const DESCRIPTIONS = {
  draft: "articles.deleteDraftDescription",
  unpublished: "articles.deleteDescription",
  published: "articles.deletePublishedDescription",
} as const;

type Props = {
  /** 確かめるときに見せるタイトル。 */
  title: string;
  /** 削除するものの状態(公開中は、公開サイトからも消えることを知らせる)。 */
  status: keyof typeof DESCRIPTIONS;
  /** 開いているか。 */
  isOpen: boolean;
  /** 削除を送っているか。 */
  isPending: boolean;
  /** 削除せずに閉じる操作。 */
  onCancel: () => void;
  /** 削除する操作。 */
  onDelete: () => void;
};

/** タイトルを見せて、記事か下書きを削除してよいか確かめる Dialog。 */
export const DeleteArticleDialog = ({
  title,
  status,
  isOpen,
  isPending,
  onCancel,
  onDelete,
}: Props): ReactNode => {
  const t = useTranslate();
  const descriptionId = useId();

  return (
    <Dialog
      descriptionId={descriptionId}
      isOpen={isOpen}
      isPending={isPending}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
      title={t("articles.deleteTitle", { title })}
    >
      <Text id={descriptionId}>{t(DESCRIPTIONS[status])}</Text>
      <HStack gap={2} justify="end">
        <Button isDisabled={isPending} onPress={onCancel}>
          {t("articles.cancel")}
        </Button>
        <Button
          isPending={isPending}
          pendingLabel={t("ui.pending")}
          tone="danger"
          onPress={onDelete}
        >
          {t("articles.delete")}
        </Button>
      </HStack>
    </Dialog>
  );
};
