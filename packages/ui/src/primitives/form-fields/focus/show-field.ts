const FOCUSABLE = "input:not([type=hidden]),textarea,button,[role=spinbutton]";
const LABELLED_GROUP = "fieldset[aria-labelledby]";

const isFocusTarget = (element: Element): element is HTMLElement =>
  element instanceof HTMLElement &&
  element.matches(FOCUSABLE) &&
  !element.matches(":disabled") &&
  element.tabIndex >= 0 &&
  element.closest("[aria-hidden=true]") === null;

const headingOf = (field: Element): Element | null => {
  const group = field.matches(LABELLED_GROUP)
    ? field
    : field.querySelector(`:scope > ${LABELLED_GROUP}`);

  const id = group?.getAttribute("aria-labelledby");

  return typeof id === "string"
    ? document.querySelector(`#${CSS.escape(id)}`)
    : null;
};

/** 見せ方の選び方。 */
type Options = {
  /** 1つの欄を、見える所まで動かすか、画面の真ん中に置くか。 */
  readonly block: "nearest" | "center";
  /** 滑らかにスクロールするか。 */
  readonly isSmooth?: boolean;
};

/** 欄かまとまりの見出しをスクロールして見せ、最初に操作できる要素へ focus を移す。 */
export const showField = (
  field: Element,
  { block, isSmooth = false }: Options,
): void => {
  const heading = headingOf(field);

  const reducesMotion = globalThis.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  const target =
    field instanceof HTMLElement && field.hasAttribute("tabindex")
      ? field
      : [...field.querySelectorAll(FOCUSABLE)].find((element) =>
          isFocusTarget(element),
        );

  (heading ?? field).scrollIntoView({
    behavior: isSmooth && !reducesMotion ? "smooth" : "instant",
    block: heading === null ? block : "center", // 画面より長いまとまりでも、見出しが見えるようにする
  });
  target?.focus({ preventScroll: true });
};
