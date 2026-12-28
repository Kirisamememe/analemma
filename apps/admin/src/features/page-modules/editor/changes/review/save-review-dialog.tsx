import { type ReactNode, useSyncExternalStore } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { Modal } from "@analemma/ui/primitives/overlays";

import { ReviewBody } from "../../../ui/editor/review/review-body";
import type { SaveReview } from "../hooks/use-save-review";
import { ReviewedChange } from "./reviewed-change";

import { useTranslate } from "@/i18n/use-translate";

/** 保存の確認の Dialog に渡す値。 */
type Props = {
  /** 変更を見せて答えを待つ store。 */
  review: SaveReview;
  /** 公開中のページモジュールか。 */
  isPublished: boolean;
};

/** 保存の前に、変えたフィールドの前後の違いを見せて確かめる Dialog。 */
export const SaveReviewDialog = ({ review, isPublished }: Props): ReactNode => {
  const t = useTranslate();
  const state = useSyncExternalStore(review.subscribe, review.getState);
  const { _tag, reviewed } = state;
  const isSending = _tag === "Sending";

  if (reviewed === undefined) return null;

  const cancel = (): void => {
    review.answer(false);
  };

  return (
    <Modal
      closeLabel={t("ui.close")}
      footer={{
        end: (
          <>
            <Button isDisabled={isSending} onPress={cancel}>
              {t("ui.cancel")}
            </Button>
            <Button
              isPending={isSending}
              onPress={() => {
                review.answer(true);
              }}
              pendingLabel={t("ui.pending")}
              tone="primary"
            >
              {t("pageModuleEditor.save")}
            </Button>
          </>
        ),
      }}
      isOpen={_tag !== "Closed"}
      isPending={isSending}
      onClosed={review.closed}
      onOpenChange={(isOpen) => {
        if (!isOpen) cancel();
      }}
      title={t("pageModuleEditor.review.title", {
        count: reviewed.changes.length,
      })}
    >
      <ReviewBody
        note={isPublished ? t("pageModuleEditor.review.published") : undefined}
      >
        {reviewed.changes.map((change) => (
          <ReviewedChange change={change} key={change.name} pair={reviewed} />
        ))}
      </ReviewBody>
    </Modal>
  );
};
