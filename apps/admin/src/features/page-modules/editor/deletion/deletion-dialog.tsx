import type { ReactNode } from "react";

import type { usePageDeletion } from "./hooks/use-page-deletion";

import { ConfirmDialog } from "@/components/confirm-dialog/ui/confirm-dialog";
import { useTranslate } from "@/i18n/use-translate";

/** 削除の確認の Dialog に渡す値。 */
type Props = {
  /** ページモジュールのタイトル。 */
  title: string;
  /** ページモジュールの削除。 */
  deletion: ReturnType<typeof usePageDeletion>;
};

/** タイトルを見せて、ページモジュールを削除してよいかを確かめる Dialog。 */
export const DeletionDialog = ({ title, deletion }: Props): ReactNode => {
  const t = useTranslate();

  return (
    <ConfirmDialog
      confirmLabel={t("pageModules.delete")}
      description={t("pageModules.deleteDescription")}
      isConfirmDisabled={deletion.isGone}
      isOpen={deletion.isOpen}
      isPending={deletion.isPending}
      onCancel={deletion.cancel}
      onConfirm={deletion.confirm}
      title={t("pageModules.deleteTitle", { title })}
    />
  );
};
