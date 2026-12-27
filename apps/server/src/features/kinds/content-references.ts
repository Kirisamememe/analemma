import type { FieldDefinition, PageModuleContent } from "@analemma/contract";

type ContentValue = PageModuleContent[string];

/** 中身の値が、項目のキーと値の組かを返す。 */
export const isContentRecord = (
  value: ContentValue,
): value is PageModuleContent =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const listFieldImageIds = (
  field: FieldDefinition,
  value: ContentValue,
): string[] => {
  switch (field.type) {
    case "image":
      return typeof value === "string" ? [value.toLowerCase()] : [];
    case "group":
      return isContentRecord(value) ? listImageIds(field.fields, value) : [];
    case "repeat":
      return Array.isArray(value)
        ? value.flatMap((item) =>
            isContentRecord(item) ? listImageIds(field.fields, item) : [],
          )
        : [];
    case "text":
    case "longText":
    case "number":
    case "boolean":
    case "date":
    case "url":
    case "select":
      return [];
  }
};

const listImageIds = (
  fields: readonly FieldDefinition[],
  content: PageModuleContent,
): string[] =>
  fields.flatMap((field) => {
    if (!Object.hasOwn(content, field.key)) return [];

    const value = content[field.key];

    return value === undefined ? [] : listFieldImageIds(field, value);
  });

/** ページモジュールの中身が参照しているもの(ID は小文字・重複無し)。 */
export type ContentReferences = {
  /** 画像の項目が指す画像の ID。 */
  readonly imageIds: string[];
};

/** 今の定義にある項目だけをたどり、中身が参照している画像の ID を集める。 */
export const collectContentReferences = (
  fields: readonly FieldDefinition[],
  content: PageModuleContent,
): ContentReferences => ({
  imageIds: [...new Set(listImageIds(fields, content))],
});
