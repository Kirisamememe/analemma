import { type ReactNode, useSyncExternalStore } from "react";

import { showField } from "@analemma/ui/primitives/form-fields";

import { ChangedFields } from "../../ui/editor/panel/changed-fields";
import type { ChangedField } from "../changes/logic/changes";
import { describeChange } from "../changes/logic/describe-change";
import type { ChangeTracker } from "../hooks/use-change-tracker";
import { fieldAnchorId } from "../logic/field-anchor";
import { usePageOperations } from "../operations/hooks/use-page-operations";

import { useIsSubmitting } from "@/components/forms";
import { useTranslate } from "@/i18n/use-translate";

const jumpTo = (name: string): void => {
  const anchor = document.querySelector(`#${CSS.escape(fieldAnchorId(name))}`);

  if (anchor !== null) showField(anchor, { block: "center", isSmooth: true });
};

/** 変えたフィールドの欄に渡す値。 */
type Props = {
  /** 保存した値との違いを答える store。 */
  changes: ChangeTracker;
  /** 欄を片付けてから、渡した処理を呼ぶ関数(無ければすぐに呼ぶ)。 */
  onLeave?: ((next: () => void) => void) | undefined;
};

/** 変えたフィールドの一覧。 */
export const ChangedFieldsSection = ({
  changes,
  onLeave,
}: Props): ReactNode => {
  const t = useTranslate();
  const isSubmitting = useIsSubmitting();
  const { compareField, askReset } = usePageOperations();
  const changed = useSyncExternalStore(changes.subscribe, changes.getChanges);

  if (changed.length === 0) return null;

  const show = ({ name }: ChangedField): void => {
    if (onLeave === undefined) jumpTo(name);
    else {
      onLeave(() => {
        jumpTo(name);
      });
    }
  };

  return (
    <ChangedFields
      fields={changed.map((change) => ({
        name: change.name,
        label: describeChange(change, t),
        onShow: () => {
          show(change);
        },
        onCompare: () => {
          compareField(change);
        },
        onReset: () => {
          askReset(change);
        },
      }))}
      isResetDisabled={isSubmitting}
    />
  );
};
