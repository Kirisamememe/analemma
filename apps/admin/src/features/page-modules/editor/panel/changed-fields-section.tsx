import { type ReactNode, useState, useSyncExternalStore } from "react";

import { showField } from "@analemma/ui/primitives/form-fields";

import { ChangedFields } from "../../ui/editor/panel/changed-fields";
import type { ChangedField, ValuePair } from "../changes/logic/changes";
import { describeChange } from "../changes/logic/describe-change";
import { FieldChangesDialog } from "../changes/review/field-changes-dialog";
import type { ChangeTracker } from "../hooks/use-change-tracker";
import { fieldAnchorId } from "../logic/field-anchor";

import { ConfirmDialog } from "@/components/confirm-dialog/ui/confirm-dialog";
import { useIsSubmitting } from "@/components/forms";
import { useTranslate } from "@/i18n/use-translate";

const jumpTo = (name: string): void => {
  const anchor = document.querySelector(`#${CSS.escape(fieldAnchorId(name))}`);

  if (anchor !== null) showField(anchor, { block: "center", isSmooth: true });
};

/** 一覧のボタンから開いた Dialog に見せるもの。 */
type Opened = {
  /** 違いを見るのか、リセットしてよいかを尋ねるのか。 */
  readonly action: "Compare" | "Reset";
  /** 開いているか。 */
  readonly isOpen: boolean;
  /** 選んだフィールド。 */
  readonly change: ChangedField;
  /** 開いたときの、保存した値と今の値。 */
  readonly pair: ValuePair;
};

/** 変えたフィールドの欄に渡す値。 */
type Props = {
  /** 保存した値との違いを答える store。 */
  changes: ChangeTracker;
  /** フィールドを保存した値に戻す関数。 */
  onReset: (name: string) => void;
  /** 欄を片付けてから、渡した処理を呼ぶ関数(無ければすぐに呼ぶ)。 */
  onLeave?: ((next: () => void) => void) | undefined;
};

/** 変えたフィールドの一覧と、違いの表示と、確かめてからのリセット。 */
export const ChangedFieldsSection = ({
  changes,
  onReset,
  onLeave,
}: Props): ReactNode => {
  const t = useTranslate();
  const isSubmitting = useIsSubmitting();
  const [opened, setOpened] = useState<Opened>();
  const changed = useSyncExternalStore(changes.subscribe, changes.getChanges);

  if (changed.length === 0 && opened === undefined) return null;

  const show = ({ name }: ChangedField): void => {
    if (onLeave === undefined) jumpTo(name);
    else {
      onLeave(() => {
        jumpTo(name);
      });
    }
  };

  const open = (action: Opened["action"], change: ChangedField): void => {
    setOpened({ action, isOpen: true, change, pair: changes.getPair() });
  };

  const close = (): void => {
    setOpened((last) => last && { ...last, isOpen: false }); // 閉じ終えるまで中身を残す
  };

  const reset = (): void => {
    if (opened?.isOpen !== true) return; // 閉じ始めた後に遅れて届いた押下では戻さない

    close();
    onReset(opened.change.name);
  };

  return (
    <>
      {changed.length > 0 && (
        <ChangedFields
          fields={changed.map((change) => ({
            name: change.name,
            label: describeChange(change, t),
            onShow: () => {
              show(change);
            },
            onCompare: () => {
              open("Compare", change);
            },
            onReset: () => {
              open("Reset", change);
            },
          }))}
          isResetDisabled={isSubmitting}
        />
      )}
      {opened !== undefined && (
        <>
          <FieldChangesDialog
            change={opened.change}
            isOpen={opened.isOpen && opened.action === "Compare"}
            onClose={close}
            pair={opened.pair}
          />
          <ConfirmDialog
            confirmLabel={t("pageModuleEditor.reset")}
            description={t("pageModuleEditor.resetDescription")}
            isOpen={opened.isOpen && opened.action === "Reset"}
            onCancel={close}
            onConfirm={reset}
            title={t("pageModuleEditor.resetTitle", {
              field: describeChange(opened.change, t),
            })}
          />
        </>
      )}
    </>
  );
};
