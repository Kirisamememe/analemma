import { within } from "@testing-library/react";

import { followsPeriodRule } from "./period-rule";

const CJK_LANGUAGE = /^(?:ja|ko|zh)(?:-|$)/iv;

/** CJK のガイドの句点の付け方が、画面の文言の決まりに合わないか。 */
const breaksPeriodRule = (lang: string, guide: string): boolean =>
  CJK_LANGUAGE.test(lang) && !followsPeriodRule(guide.trimEnd());

/** 表示中のフォームで、句点の付け方が決まりに合わない、CJK の文字数や書式の案内を探す。 */
export const findMispunctuatedFieldGuides = (
  root: HTMLElement,
  lang: string,
): string[] => {
  if (!CJK_LANGUAGE.test(lang)) return [];

  const ids = new Set<string>();
  const scope = within(root);

  for (const role of [
    "textbox",
    "spinbutton",
    "checkbox",
    "combobox",
    "group",
    "button",
  ]) {
    for (const control of scope.queryAllByRole(role, { hidden: true })) {
      const description = control.getAttribute("aria-describedby");

      if (description) {
        for (const id of description.split(/\s+/v)) ids.add(id);
      }
    }
  }

  return [...ids].flatMap((id) => {
    const guide = root.ownerDocument.querySelector<HTMLElement>(
      `#${CSS.escape(id)}`,
    );

    return guide?.slot === "description" &&
      breaksPeriodRule(guide.lang || lang, guide.textContent)
      ? [guide.textContent]
      : [];
  });
};
