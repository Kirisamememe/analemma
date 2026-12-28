import type { ChangedField } from "./changes";

import type { useTranslate } from "@/i18n/use-translate";

/** 変えたフィールドの、外側のまとまりとそれ自身の名前。 */
type ChangeName = {
  /** 外側のまとまりの名前と区切り(最上位のフィールドでは空)。 */
  readonly group: string;
  /** フィールドの名前。 */
  readonly label: string;
};

/** 変えたフィールドの名前を、外側のまとまりと、そのフィールドに分ける。 */
export const nameChange = (
  { name, steps }: Pick<ChangedField, "name" | "steps">,
  t: ReturnType<typeof useTranslate>,
): ChangeName => {
  const names = steps.map(({ label, position }) =>
    position === undefined
      ? label
      : t("pageModuleEditor.item", { label, position }),
  );

  return {
    group: names
      .slice(0, -1)
      .map((outer) => outer + " / ")
      .join(""),
    label:
      names.at(-1) ??
      t(name === "slug" ? "pageModuleEditor.slug" : "pageModuleEditor.title"),
  };
};

/** 変えたフィールドを、外側のまとまりから並べた名前にする。 */
export const describeChange = (
  change: Pick<ChangedField, "name" | "steps">,
  t: ReturnType<typeof useTranslate>,
): string => {
  const { group, label } = nameChange(change, t);

  return group + label;
};
