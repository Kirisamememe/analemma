import { showField } from "./show-field";

/** 範囲の中の最初の誤りの欄を見せて、focus を移す。 */
export const focusFirstInvalidField = (container: Element | null): void => {
  requestAnimationFrame(() => {
    const field = container?.querySelector("[data-invalid]"); // React Aria Components が誤りの欄の外枠に付ける

    if (field instanceof Element) showField(field, { block: "nearest" });
  });
};
