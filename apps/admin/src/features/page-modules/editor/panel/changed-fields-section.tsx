import { type ReactNode, useState, useSyncExternalStore } from "react";

import { ChangedFields } from "../../ui/editor/panel/changed-fields";
import { describeChange } from "../changes/logic/describe-change";
import type { ChangeTracker } from "../hooks/use-change-tracker";
import { fieldAnchorId } from "../logic/field-anchor";

import { ConfirmDialog } from "@/components/confirm-dialog/ui/confirm-dialog";
import { useIsSubmitting } from "@/components/forms";
import { useTranslate } from "@/i18n/use-translate";

const FOCUSABLE =
  "input:not([type=hidden]), textarea, button, [role=spinbutton]";

const isFocusable = (element: HTMLElement): boolean =>
  element.tabIndex >= 0 &&
  !element.matches(":disabled") &&
  element.closest("[aria-hidden=true]") === null;

const elementOf = (id: string): Element | null =>
  document.querySelector(`#${CSS.escape(id)}`);

const showField = (name: string): void => {
  const anchor = elementOf(fieldAnchorId(name));

  const headingId = anchor
    ?.querySelector("fieldset[aria-labelledby]")
    ?.getAttribute("aria-labelledby");

  const heading = typeof headingId === "string" ? elementOf(headingId) : null; // 長い repeat でも見出しが見えるようにする

  const reducesMotion = globalThis.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  (heading ?? anchor)?.scrollIntoView({
    behavior: reducesMotion ? "instant" : "smooth",
    block: "center",
  });
  [...(anchor?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])]
    .find((element) => isFocusable(element))
    ?.focus({ preventScroll: true });
};

/** 変えたフィールドの欄に渡す値。 */
type Props = {
  /** 保存した値との違いを答える store。 */
  changes: ChangeTracker;
  /** フィールドを保存した値に戻す関数。 */
  onReset: (name: string) => void;
};

/** 変えたフィールドの一覧と、確かめてからのリセット。 */
export const ChangedFieldsSection = ({
  changes,
  onReset,
}: Props): ReactNode => {
  const t = useTranslate();
  const isSubmitting = useIsSubmitting();

  const [asked, setAsked] = useState({ isOpen: false, name: "", label: "" });

  const changed = useSyncExternalStore(changes.subscribe, changes.getChanges);

  const fields = changed.map((change) => ({
    name: change.name,
    label: describeChange(change, t),
  }));

  const close = (): void => {
    setAsked((previous) => ({ ...previous, isOpen: false }));
  };

  const resetAsked = (): void => {
    if (!asked.isOpen) return; // 閉じ始めた後に遅れて届いた押下では戻さない

    close();
    onReset(asked.name);
  };

  return (
    <>
      {fields.length > 0 && (
        <ChangedFields
          fields={fields}
          isResetDisabled={isSubmitting}
          onReset={(field) => {
            setAsked({ isOpen: true, ...field });
          }}
          onShow={showField}
        />
      )}
      <ConfirmDialog
        confirmLabel={t("pageModuleEditor.reset")}
        description={t("pageModuleEditor.resetDescription")}
        isOpen={asked.isOpen}
        onCancel={close}
        onConfirm={resetAsked}
        title={t("pageModuleEditor.resetTitle", { field: asked.label })}
      />
    </>
  );
};
