import {
  type FieldDefinition,
  type PageModuleContent,
  booleanValue,
  dateValue,
  imageId,
  longTextValue,
  numberValue,
  textValue,
  toContentSchema,
  urlValue,
} from "@analemma/contract";

import type {
  EditorBase,
  EditorValues,
  FlatContent,
  UnknownKeys,
} from "./logic/flat-content";

/** フォームを作るときに決まる値と、フォームの最初の値。 */
type EditorStart = EditorBase & {
  /** フォームの最初の値。 */
  readonly values: EditorValues;
};

/** 保存したページモジュールのうち、フォームで編集する値。 */
type StoredPage = {
  /** slug。 */
  readonly slug: string;
  /** タイトル。 */
  readonly title: string;
  /** 中身。 */
  readonly content: PageModuleContent;
};

type FlatContentOptions = {
  /** 保存した中身。 */
  readonly content?: PageModuleContent | undefined;
  /** 展開の起点になる場所。 */
  readonly prefix?: string;
};

type VisitTarget = {
  /** この段の保存した中身。 */
  readonly group: PageModuleContent | undefined;
  /** 親の場所。 */
  readonly parent: string;
};

const groupContent = (
  value: PageModuleContent[string] | undefined,
): PageModuleContent =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? value
    : {};

/** 種類の定義と保存した中身から、フラットなフォームの値と定義に無いキーを作る。 */
export const toFlatContent = (
  fields: readonly FieldDefinition[],
  { content, prefix = "" }: FlatContentOptions = {},
): FlatContent & {
  /** 段ごとの、定義に無いキーと値。 */
  readonly unknownKeys: UnknownKeys;
} => {
  const flat: FlatContent = { content: {}, items: {} };
  const unknownKeys = new Map<string, PageModuleContent>();

  const visit = (
    definitions: readonly FieldDefinition[],
    { group, parent }: VisitTarget,
  ): void => {
    const keys = new Set(definitions.map(({ key }) => key));

    unknownKeys.set(
      parent,
      Object.fromEntries(
        Object.entries(group ?? {}).filter(([key]) => !keys.has(key)),
      ),
    );

    for (const field of definitions) {
      const path = parent + field.key;
      const value = group?.[field.key];

      switch (field.type) {
        case "image":
          flat.content[path] = imageId.safeParse(value).data ?? null;
          break;
        case "text":
          flat.content[path] = textValue.safeParse(value).data ?? "";
          break;
        case "longText":
          flat.content[path] = longTextValue.safeParse(value).data ?? "";
          break;
        case "url":
          flat.content[path] =
            typeof value === "string" && urlValue.safeParse(value).success
              ? value
              : "";
          break;
        case "number":
          flat.content[path] = numberValue.safeParse(value).data ?? null;
          break;
        case "boolean":
          flat.content[path] =
            booleanValue.safeParse(value).data ?? field.default;
          break;
        case "date":
          flat.content[path] = dateValue.safeParse(value).data ?? null;
          break;
        case "select":
          flat.content[path] =
            field.options.find((option) => option.value === value)?.value ??
            null;
          break;
        case "group":
          visit(field.fields, {
            group: group === undefined ? undefined : groupContent(value),
            parent: path + "/",
          });
          break;
        case "repeat": {
          const rows = Array.isArray(value) ? value : [];
          const ids: string[] = [];

          for (const item of rows) {
            const id = crypto.randomUUID();
            ids.push(id);
            visit(field.fields, {
              group: groupContent(item),
              parent: path + "/" + id + "/",
            });
          }

          flat.items[path] = ids;
          break;
        }
      }
    }
  };

  visit(fields, { group: content, parent: prefix });

  return { ...flat, unknownKeys };
};

/** 種類の定義と保存したページモジュール(作成なら無し)から、フォームの最初の値を作る。 */
export const createEditorValues = (
  fields: readonly FieldDefinition[],
  page?: StoredPage,
): EditorStart => {
  const { content, items, unknownKeys } = toFlatContent(fields, {
    content: page?.content,
  });

  return {
    fields,
    unknownKeys,
    values: {
      slug: page?.slug ?? "",
      title: page?.title ?? "",
      content,
      items,
    },
  };
};

/** 取得済みの定義で保存した中身を編集できるかを確かめる。 */
export const storedContentCheck = (content?: PageModuleContent) => {
  const checked = new WeakMap<readonly FieldDefinition[], boolean>();
  return (fields: readonly FieldDefinition[]): boolean => {
    if (content === undefined) return true;

    const known = checked.get(fields);

    if (known !== undefined) return known;

    const result = toContentSchema({ fields, unknownKeys: "keep" }).safeParse(
      content,
      { reportInput: true },
    );

    const usable =
      result.success ||
      result.error.issues.every((issue) => issue.input === undefined);

    checked.set(fields, usable);

    return usable;
  };
};
