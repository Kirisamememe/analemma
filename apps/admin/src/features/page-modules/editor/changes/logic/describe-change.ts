import type { ChangedField } from "./changes";

import type { useTranslate } from "@/i18n/use-translate";

/** 変えたフィールドを、外側のまとまりから並べた名前にする。 */
export const describeChange = (
  { name, steps }: Pick<ChangedField, "name" | "steps">,
  t: ReturnType<typeof useTranslate>,
): string => {
  if (steps.length === 0) {
    return t(
      name === "slug" ? "pageModuleEditor.slug" : "pageModuleEditor.title",
    );
  }

  return steps
    .map(({ label, position }) =>
      position === undefined
        ? label
        : t("pageModuleEditor.item", { label, position }),
    )
    .join(" / ");
};
