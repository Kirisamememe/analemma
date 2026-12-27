import { fieldAnchorId } from "../logic/field-anchor";

const FOCUSABLE =
  "input:not([type=hidden]), textarea, button, [role=spinbutton]";

const isFocusable = (element: HTMLElement): boolean =>
  element.tabIndex >= 0 &&
  !element.matches(":disabled") &&
  element.closest("[aria-hidden=true]") === null;

/** フィールドを見える所までスクロールし、最初の入力欄に focus を移す関数を返す。 */
export const useFieldJump =
  () =>
  (name: string): void => {
    const anchor = document.querySelector(
      `#${CSS.escape(fieldAnchorId(name))}`,
    );

    anchor?.scrollIntoView({ block: "start" });
    [...(anchor?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])]
      .find((element) => isFocusable(element))
      ?.focus({ preventScroll: true });
  };
