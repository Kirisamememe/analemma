import type { ReactNode } from "react";

import { Modal } from "@analemma/ui/primitives/overlays";

import { ReviewBody } from "../../../ui/editor/review/review-body";
import type { ChangedField, ValuePair } from "../logic/changes";
import { ReviewedChange } from "./reviewed-change";

import { useTranslate } from "@/i18n/use-translate";

/** 1つのフィールドの変更内容の Dialog に渡す値。 */
type Props = {
  /** 変えたフィールド。 */
  change: ChangedField;
  /** 開いたときの、保存した値と今の値。 */
  pair: ValuePair;
  /** 開いているか。 */
  isOpen: boolean;
  /** 閉じるときに呼ぶ関数。 */
  onClose: () => void;
};

/** 選んだフィールドだけの、前後の違いを見せる Dialog。 */
export const FieldChangesDialog = ({
  change,
  pair,
  isOpen,
  onClose,
}: Props): ReactNode => {
  const t = useTranslate();

  return (
    <Modal
      closeLabel={t("ui.close")}
      isOpen={isOpen}
      onOpenChange={onClose}
      title={t("pageModuleEditor.fieldChanges")}
    >
      <ReviewBody note={undefined}>
        <ReviewedChange change={change} pair={pair} />
      </ReviewBody>
    </Modal>
  );
};
