import {
  type FieldDefinition,
  type PageModuleContent,
  booleanValue,
  dateValue,
  imageId,
  longTextValue,
  numberValue,
  textValue,
  urlValue,
} from "@analemma/contract";

/** フラットなフォームの各項目が持つ値。 */
export type FlatFieldValue = string | number | boolean | null;

/** フォームで編集する項目の値と repeat の並び。 */
export type FlatContent = {
  /** 項目の場所ごとの値。 */
  content: Record<string, FlatFieldValue>;
  /** repeat の場所ごとの要素の ID。 */
  items: Record<string, string[]>;
};

/** 段ごとの、定義に無いキーと値。 */
export type UnknownKeys = ReadonlyMap<string, PageModuleContent>;

/** フォームの値(slug・タイトルと、項目の値と repeat の並び)。 */
export type EditorValues = FlatContent & {
  /** slug。 */
  slug: string;
  /** タイトル。 */
  title: string;
};

/** フォームを作ったときに決まり、保存のたびに使う値。 */
export type EditorBase = {
  /** 種類の定義の項目。 */
  readonly fields: readonly FieldDefinition[];
  /** 段ごとの、定義に無いキーと値。 */
  readonly unknownKeys: UnknownKeys;
};

type FlatContentOptions = {
  /** 保存した中身。 */
  readonly content?: PageModuleContent | undefined;
  /** repeat の要素に振る ID を作る関数。 */
  readonly nextId: () => string;
  /** 展開の起点になる場所。 */
  readonly prefix?: string;
};

type ContentSource = {
  /** 種類の定義の項目。 */
  readonly fields: readonly FieldDefinition[];
  /** 段ごとの、定義に無いキーと値。 */
  readonly unknownKeys?: UnknownKeys;
};

type VisitTarget = {
  /** この段の保存した中身。 */
  readonly group: PageModuleContent | undefined;
  /** 親の場所。 */
  readonly parent: string;
};

type GroupContent = {
  /** この段から送る中身。 */
  readonly content: PageModuleContent;
  /** この段か内側に、入力した値・repeat の要素・定義に無いキーがあるか。 */
  readonly hasInput: boolean;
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
  { content, nextId, prefix = "" }: FlatContentOptions,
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
            const id = nextId();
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
        case "image": {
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
