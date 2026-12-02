import type { FieldDefinition, PageModuleContent } from "@analemma/contract";

import { isFormGroup } from "./is-form-group";

import type { ContentForm } from "@/features/page-modules/content-form";

type GroupContent = {
  /** この段から送る中身。 */
  readonly content: PageModuleContent;
  /** この段か内側に、入力した値・repeat の要素・定義に無いキーがあるか。 */
  readonly hasInput: boolean;
};

const writeGroup = (
  fields: readonly FieldDefinition[],
  form: ContentForm,
): GroupContent => {
  const entries = Object.entries(form.unknownKeys);
  let hasInput = entries.length > 0;

  for (const field of fields) {
    const value = form.values[field.key];

    if (field.type === "group" && isFormGroup(value)) {
      const nested = writeGroup(field.fields, value);

      if (!field.optional || nested.hasInput) {
        entries.push([field.key, nested.content]);
      }

      hasInput ||= nested.hasInput;
    } else if (field.type === "repeat" && Array.isArray(value)) {
      if (!field.optional || value.length > 0) {
        entries.push([
          field.key,
          value.map((item) => writeGroup(field.fields, item.value).content),
        ]);
      }

      hasInput ||= value.length > 0;
    } else if (
      value !== undefined &&
      value !== "" &&
      typeof value !== "object"
    ) {
      entries.push([field.key, value]);
      hasInput ||= field.type !== "boolean" || value !== field.default;
    }
  }

  return { content: Object.fromEntries(entries), hasInput };
};

/** フォームから、ページモジュールの保存で送る中身を作る。 */
export const toPageModuleContent = (
  fields: readonly FieldDefinition[],
  form: ContentForm,
): PageModuleContent => writeGroup(fields, form).content;
