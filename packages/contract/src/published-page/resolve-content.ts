import type { FieldDefinition } from "../kinds/field-definition";
import type { PageModuleContent } from "../page-modules/page-module-values";
import { isContentRecord } from "./content-references";

type ContentValue = PageModuleContent[string];

/** 画像と記事コレクションのフィールドを、呼び出し元の値に置き換えた中身の値。 */
export type ResolvedValue<Resolved> =
  | ContentValue
  | Resolved
  | ResolvedValue<Resolved>[]
  | ResolvedContent<Resolved>;

/** 画像と記事コレクションのフィールドを、呼び出し元の値に置き換えた中身。 */
export type ResolvedContent<Resolved> = {
  /** フィールドのキーごとの値。 */
  [key: string]: ResolvedValue<Resolved>;
};

/** 保存した ID(小文字)を、フィールドの型ごとに置き換える関数。 */
export type ContentResolvers<Resolved> = {
  /** 画像の ID を置き換える。 */
  readonly image: (id: string) => Resolved;
  /** 記事コレクションの条件のタグの ID を置き換える。 */
  readonly articleCollection: (tagId: string) => Resolved;
};

/** 中身の置き換えの入力。 */
export type ResolveContentInput<Resolved> = {
  /** フィールドの定義。 */
  readonly fields: readonly FieldDefinition[];
  /** 置き換える前の中身。 */
  readonly content: PageModuleContent;
  /** フィールドの型ごとの、置き換える関数。 */
  readonly resolvers: ContentResolvers<Resolved>;
};

/** 1つのフィールドの値を置き換えるための引数。 */
type FieldResolution<Resolved> = {
  /** 置き換える前の値。 */
  readonly value: ContentValue;
  /** フィールドの型ごとの、置き換える関数。 */
  readonly resolvers: ContentResolvers<Resolved>;
};

const resolveFieldValue = <Resolved>(
  field: FieldDefinition,
  { value, resolvers }: FieldResolution<Resolved>,
): ResolvedValue<Resolved> => {
  switch (field.type) {
    case "image":
    case "articleCollection":
      return typeof value === "string"
        ? resolvers[field.type](value.toLowerCase())
        : value;
    case "group":
      return isContentRecord(value)
        ? resolveContent({ fields: field.fields, content: value, resolvers })
        : value;
    case "repeat":
      return Array.isArray(value)
        ? value.map((item) =>
            isContentRecord(item)
              ? resolveContent({
                  fields: field.fields,
                  content: item,
                  resolvers,
                })
              : item,
          )
        : value;
    case "text":
    case "longText":
    case "number":
    case "boolean":
    case "date":
    case "url":
    case "select":
      return value;
  }
};

/** 元のオブジェクトを変えずに、画像と記事コレクションのフィールドだけを置き換えた新しいオブジェクトを返す。 */
export const resolveContent = <Resolved>({
  fields,
  content,
  resolvers,
}: ResolveContentInput<Resolved>): ResolvedContent<Resolved> => {
  const result: ResolvedContent<Resolved> = { ...content };

  for (const field of fields) {
    if (!Object.hasOwn(content, field.key)) continue;

    const value = content[field.key];

    if (value === undefined) continue;

    result[field.key] = resolveFieldValue(field, { value, resolvers });
  }

  return result;
};
