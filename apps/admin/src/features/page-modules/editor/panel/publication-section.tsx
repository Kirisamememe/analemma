import type { ReactNode } from "react";

import { DeleteButton } from "../../ui/editor/delete-button";
import { PublicationControl } from "../../ui/editor/panel/publication-control";
import { usePageOperations } from "../operations/hooks/use-page-operations";

import { useIsSubmitting } from "@/components/forms";

/** 編集の画面の公開状態の欄に渡す値。 */
type Props = {
  /** 公開しているか。 */
  published: boolean;
};

/** 編集するページモジュールの公開状態と、その切り替えと削除。 */
export const PublicationSection = ({ published }: Props): ReactNode => {
  const { isPublishing, askPublication, askDeletion } = usePageOperations();
  const isSubmitting = useIsSubmitting();

  return (
    <PublicationControl
      isDisabled={isSubmitting}
      isPending={isPublishing}
      onToggle={askPublication}
      published={published}
    >
      <DeleteButton isDisabled={isSubmitting} onPress={askDeletion} />
    </PublicationControl>
  );
};
