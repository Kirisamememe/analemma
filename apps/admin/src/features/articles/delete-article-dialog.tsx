import { type ReactNode, useId } from "react";

import { HStack } from "@analemma/ui/layout";
import { Button } from "@analemma/ui/primitives/button";
import { Dialog } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

import {
  type ArticleDeletion,
  useDeleteArticle,
} from "@/features/articles/hooks/use-delete-article";
import { useTranslate } from "@/i18n/use-translate";

const DESCRIPTIONS = {
  draft: "articles.deleteDraftDescription",
  unpublished: "articles.deleteDescription",
  published: "articles.deletePublishedDescription",
} as const;

type Props = {
  /** 開いているか。 */
  isOpen: boolean;
  /** 削除する記事か下書き。 */
  deletion: ArticleDeletion;
  /** 閉じる関数。 */
  onClose: () => void;
};

/** タイトルを見せて確かめてから、記事か下書きを削除する Dialog。 */
export const DeleteArticleDialog = ({
  isOpen,
  deletion,
  onClose,
}: Props): ReactNode => {
  const t = useTranslate();
  const descriptionId = useId();

  const { isPending, remove, cancel } = useDeleteArticle({
    deletion,
    isOpen,
    onClose,
  });

  return (
    <Dialog
      descriptionId={descriptionId}
      isOpen={isOpen}
      isPending={isPending}
      onOpenChange={(open) => {
        if (!open) cancel();
      }}
      title={t("articles.deleteTitle", { title: deletion.title })}
    >
      <Text id={descriptionId}>{t(DESCRIPTIONS[deletion.status])}</Text>
      <HStack gap={2} justify="end">
        <Button isDisabled={isPending} onPress={cancel}>
          {t("articles.cancel")}
        </Button>
        <Button
          isPending={isPending}
          pendingLabel={t("ui.pending")}
          tone="danger"
          onPress={remove}
        >
          {t("articles.delete")}
        </Button>
      </HStack>
    </Dialog>
  );
};
