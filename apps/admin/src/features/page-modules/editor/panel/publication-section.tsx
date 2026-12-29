import type { ReactNode } from "react";

import { DeleteButton } from "../../ui/editor/delete-button";
import { PublicationCard } from "../../ui/editor/panel/publication-card";
import { usePageOperations } from "../operations/hooks/use-page-operations";

import { useIsSubmitting } from "@/components/forms";

/** 編集の画面の公開状態の欄に渡す値。 */
type Props = {
  /** 公開しているか。 */
  published: boolean;
  /** 公開状態の下に並べる日時。 */
  children: ReactNode;
};

/** 編集するページモジュールの公開状態と、その切り替えと削除。 */
export const PublicationSection = ({
  published,
  children,
}: Props): ReactNode => {
  const { isPublishing, askPublication, askDeletion } = usePageOperations();
  const isSubmitting = useIsSubmitting();

  return (
    <PublicationCard
      action={<DeleteButton isDisabled={isSubmitting} onPress={askDeletion} />}
      isDisabled={isSubmitting}
      isPending={isPublishing}
      onToggle={askPublication}
      published={published}
    >
      {children}
    </PublicationCard>
  );
};
