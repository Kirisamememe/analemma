import type { FieldDefinition } from "../kinds/field-definition";
import type { PageModuleContent } from "../page-modules/page-module-values";

type ContentValue = PageModuleContent[string];

/** 中身の値が、フィールドのキーと値の組かを返す。 */
export const isContentRecord = (
  value: ContentValue,
): value is PageModuleContent =>
  typeof value === "object" && value !== null && !Array.isArray(value);

type Reference = {
  /** 参照を持つフィールドの型。 */
  readonly type: "image" | "articleCollection";
  /** 参照先の ID(小文字)。 */
  readonly id: string;
};

const listFieldReferences = (
  field: FieldDefinition,
  value: ContentValue,
): Reference[] => {
  switch (field.type) {
    case "image":
    case "articleCollection":
      return typeof value === "string"
        ? [{ type: field.type, id: value.toLowerCase() }]
        : [];
    case "group":
      return isContentRecord(value) ? listReferences(field.fields, value) : [];
    case "repeat":
      return Array.isArray(value)
        ? value.flatMap((item) =>
            isContentRecord(item) ? listReferences(field.fields, item) : [],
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

const listReferences = (
  fields: readonly FieldDefinition[],
  content: PageModuleContent,
): Reference[] =>
  fields.flatMap((field) => {
    if (!Object.hasOwn(content, field.key)) return [];

    const value = content[field.key];

    return value === undefined ? [] : listFieldReferences(field, value);
  });

/** ページモジュールの中身が参照しているもの(ID は小文字・重複無し)。 */
export type ContentReferences = {
  /** 画像のフィールドが指す画像の ID。 */
  readonly imageIds: string[];
  /** 記事コレクションの条件のタグの ID。 */
  readonly collectionTagIds: string[];
};

/** 今の定義にあるフィールドだけをたどり、中身が参照している画像とタグの ID を集める。 */
export const collectContentReferences = (
  fields: readonly FieldDefinition[],
  content: PageModuleContent,
): ContentReferences => {
  const references = listReferences(fields, content);

  const idsOf = (type: Reference["type"]): string[] => [
    ...new Set(
      references.flatMap((item) => (item.type === type ? item.id : [])),
    ),
  ];

  return {
    imageIds: idsOf("image"),
    collectionTagIds: idsOf("articleCollection"),
  };
};
