import type { ReactNode } from "react";

import { usePublication } from "../../publication/hooks/use-publication";
import { PublicationDialog } from "../../publication/publication-dialog";
import type { PageModuleSummary } from "../../queries/page-modules-query";
import { PublicationControl } from "../../ui/editor/panel/publication-control";
import { DeletePageModule } from "../delete-page-module";

import { useIsSubmitting } from "@/components/forms";

/** 編集の画面の公開状態の欄に渡す値。 */
type Props = {
  /** 編集するページモジュール。 */
  page: Pick<PageModuleSummary, "id" | "title" | "published">;
  /** 削除できたときに呼ぶ関数。 */
  onDeleted: () => void;
};

/** 編集するページモジュールの公開状態と、その切り替えと削除。 */
export const PublicationSection = ({ page, onDeleted }: Props): ReactNode => {
  const publication = usePublication(page);
  const isSubmitting = useIsSubmitting();

  return (
    <>
      <PublicationControl
        isDisabled={isSubmitting}
        isPending={publication.isPending}
        onToggle={publication.ask}
        published={page.published}
      >
        <DeletePageModule
          isDisabled={isSubmitting}
          onDeleted={onDeleted}
          page={page}
        />
      </PublicationControl>
      <PublicationDialog publication={publication} title={page.title} />
    </>
  );
};
