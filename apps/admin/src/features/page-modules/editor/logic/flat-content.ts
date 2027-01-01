import type { FieldDefinition, PageModuleContent } from "@analemma/contract";

/** フラットなフォームの各フィールドが持つ値。 */
export type FlatFieldValue = string | number | boolean | null;

/** フォームで編集するフィールドの値と repeat の並び。 */
export type FlatContent = {
  /** フィールドの場所ごとの値。 */
  content: Record<string, FlatFieldValue>;
  /** repeat の場所ごとの要素の ID。 */
  items: Record<string, string[]>;
};

/** 段ごとの、定義に無いキーと値。 */
export type UnknownKeys = ReadonlyMap<string, PageModuleContent>;

/** フォームの値(slug・タイトルと、フィールドの値と repeat の並び)。 */
export type EditorValues = FlatContent & {
  /** slug。 */
  slug: string;
  /** タイトル。 */
  title: string;
};

/** フォームを作ったときに決まり、保存のたびに使う値。 */
export type EditorBase = {
  /** 種類の定義のフィールド。 */
  readonly fields: readonly FieldDefinition[];
  /** 段ごとの、定義に無いキーと値。 */
  readonly unknownKeys: UnknownKeys;
};

type ContentSource = {
  /** 種類の定義のフィールド。 */
  readonly fields: readonly FieldDefinition[];
  /** 段ごとの、定義に無いキーと値。 */
  readonly unknownKeys?: UnknownKeys;
};

type GroupContent = {
  /** この段から送る中身。 */
  readonly content: PageModuleContent;
  /** この段か内側に、入力した値・repeat の要素・定義に無いキーがあるか。 */
  readonly hasInput: boolean;
};

/** フラットなフォームの値と定義に無いキーから、保存で送る中身を作る。 */
export const toPageModuleContent = (
  { fields, unknownKeys }: ContentSource,
  flat: FlatContent,
): PageModuleContent => {
  const writeGroup = (
    definitions: readonly FieldDefinition[],
    parent: string,
  ): GroupContent => {
    const entries: [string, PageModuleContent[string]][] = Object.entries(
      unknownKeys?.get(parent) ?? {},
    );

    let hasInput = entries.length > 0;

    for (const field of definitions) {
      const path = parent + field.key;

      switch (field.type) {
        case "group": {
          const nested = writeGroup(field.fields, path + "/");

          if (!field.optional || nested.hasInput) {
            entries.push([field.key, nested.content]);
          }

          hasInput ||= nested.hasInput;
          break;
        }
        case "repeat": {
          const ids = flat.items[path] ?? [];

          if (!field.optional || ids.length > 0) {
            entries.push([
              field.key,
              ids.map(
                (id) => writeGroup(field.fields, path + "/" + id + "/").content,
              ),
            ]);
          }

          hasInput ||= ids.length > 0;
          break;
        }
        case "text":
        case "longText":
        case "url":
        case "date":
        case "select":
        case "image":
        case "articleCollection": {
          const value = flat.content[path];

          if (typeof value === "string" && value !== "") {
            entries.push([field.key, value]);
            hasInput = true;
          }

          break;
        }
        case "number": {
          const value = flat.content[path];

          if (typeof value === "number") {
            entries.push([field.key, value]);
            hasInput = true;
          }

          break;
        }
        case "boolean": {
          const value = flat.content[path];

          if (typeof value === "boolean") {
            entries.push([field.key, value]);
            hasInput ||= value !== field.default;
          }

          break;
        }
      }
    }

    return { content: Object.fromEntries(entries), hasInput };
  };

  return writeGroup(fields, "").content;
};
