import type { ReactNode } from "react";

import type { ChangedField, ValuePair } from "../changes/logic/changes";
import { describeChange } from "../changes/logic/describe-change";
import { FieldChangesDialog } from "../changes/review/field-changes-dialog";

import { ConfirmDialog } from "@/components/confirm-dialog/ui/confirm-dialog";
import { useTranslate } from "@/i18n/use-translate";

/** 選んだフィールドの Dialog に見せるもの。 */
export type OpenedField = {
  /** 違いを見るのか、リセットしてよいかを尋ねるのか。 */
  readonly action: "Compare" | "Reset";
  /** 開いているか。 */
  readonly isOpen: boolean;
  /** 選んだフィールド。 */
  readonly change: ChangedField;
  /** 開いたときの、保存した値と今の値。 */
  readonly pair: ValuePair;
};

/** 選んだフィールドの Dialog に渡す値。 */
type Props = {
  /** Dialog に見せるもの。 */
  opened: OpenedField;
  /** 閉じるときに呼ぶ関数。 */
  onClose: () => void;
  /** フィールドを保存した値に戻す関数。 */
  onReset: (name: string) => void;
};

/** 選んだフィールドの、違いの表示と、リセットの確かめ。 */
export const ChangedFieldDialogs = ({
  opened: { action, isOpen, change, pair },
  onClose,
  onReset,
}: Props): ReactNode => {
  const t = useTranslate();

  const reset = (): void => {
    if (!isOpen) return; // 閉じ始めた後に遅れて届いた押下では戻さない

    onClose();
    onReset(change.name);
  };

  return (
    <>
      <FieldChangesDialog
        change={change}
        isOpen={isOpen && action === "Compare"}
        onClose={onClose}
        pair={pair}
      />
      <ConfirmDialog
        confirmLabel={t("pageModuleEditor.reset")}
        description={t("pageModuleEditor.resetDescription")}
        isOpen={isOpen && action === "Reset"}
        onCancel={onClose}
        onConfirm={reset}
        title={t("pageModuleEditor.resetTitle", {
          field: describeChange(change, t),
        })}
      />
    </>
  );
};
