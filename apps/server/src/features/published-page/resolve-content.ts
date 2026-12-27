import type {
  FieldDefinition,
  PageModuleContent,
  PublishedArticleSummary,
  PublishedImageValue,
} from "@analemma/contract";

import { isContentRecord } from "@/features/kinds/content-references";

type ContentValue = PageModuleContent[string];

/** 保存した ID(小文字)を、項目の型ごとに公開用の値へ変える関数。 */
export type ContentResolvers = {
  /** 画像の ID を、取得できたかを判別できる値にする。 */
  readonly image: (id: string) => PublishedImageValue;
  /** タグの ID を、そのタグで集めた記事の概要の並びにする。 */
  readonly articleCollection: (tagId: string) => PublishedArticleSummary[];
};

/** 中身の置き換えの入力。 */
export type ResolveContentInput = {
  /** 項目の定義。 */
  readonly fields: readonly FieldDefinition[];
  /** 置き換える前の中身。 */
  readonly content: PageModuleContent;
  /** 項目の型ごとの、公開用の値へ変える関数。 */
  readonly resolvers: ContentResolvers;
};

/** 1項目の値を置き換えるための引数。 */
type FieldResolution = Pick<ResolveContentInput, "resolvers"> & {
  /** 置き換える前の値。 */
  readonly value: ContentValue;
};

const resolveFieldValue = (
  field: FieldDefinition,
  { value, resolvers }: FieldResolution,
): ContentValue => {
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

/** 元のオブジェクトを変えずに、画像と記事コレクションの項目を公開用の値へ置き換えた新しいオブジェクトを返す。 */
export const resolveContent = ({
  fields,
  content,
  resolvers,
}: ResolveContentInput): PageModuleContent => {
  const result: PageModuleContent = { ...content };

  for (const field of fields) {
    if (!Object.hasOwn(content, field.key)) continue;

    const value = content[field.key];

    if (value === undefined) continue;

    result[field.key] = resolveFieldValue(field, { value, resolvers });
  }

  return result;
};
