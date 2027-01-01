import type { ReactNode } from "react";

import { ConfirmDialog } from "@/components/confirm-dialog/ui/confirm-dialog";
import {
  type ArticleDeletion,
  useDeleteArticle,
} from "@/features/articles/list/hooks/use-delete-article";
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

  const { isPending, remove, cancel } = useDeleteArticle({
    deletion,
    isOpen,
    onClose,
  });

  return (
    <ConfirmDialog
      confirmLabel={t("articles.delete")}
      description={t(DESCRIPTIONS[deletion.status])}
      isOpen={isOpen}
      isPending={isPending}
      onCancel={cancel}
      onConfirm={remove}
      title={t("articles.deleteTitle", { title: deletion.title })}
    />
  );
};
