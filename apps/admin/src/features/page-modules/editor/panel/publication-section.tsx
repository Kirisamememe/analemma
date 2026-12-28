import type { ReactNode } from "react";

import { usePublication } from "../../hooks/use-publication";
import type { PageModuleSummary } from "../../queries/page-modules-query";
import { PublicationControl } from "../../ui/editor/panel/publication-control";

import { useIsSubmitting } from "@/components/forms";

/** 編集の画面の公開状態の欄に渡す値。 */
type Props = {
  /** 編集するページモジュール。 */
  page: Pick<PageModuleSummary, "id" | "title" | "published">;
};

/** 編集するページモジュールの公開状態と、その切り替え。 */
export const PublicationSection = ({ page }: Props): ReactNode => {
  const { isPending, toggle } = usePublication(page);

  return (
    <PublicationControl
      isDisabled={useIsSubmitting()}
      isPending={isPending}
      published={page.published}
      onToggle={toggle}
    />
  );
};
