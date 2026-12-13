import type {
  ContractOutputs,
  FieldDefinition,
  PublishedImageValue,
} from "@analemma/contract";

/** 公開 API で返すページモジュールの中身。 */
export type PageModuleContent =
  ContractOutputs["public"]["pageModules"]["get"]["content"];
type ContentValue = PageModuleContent[string];

const isContentRecord = (value: ContentValue): value is PageModuleContent =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const collectFieldIds = (
  field: FieldDefinition,
  value: ContentValue,
): string[] => {
  switch (field.type) {
    case "image":
      return typeof value === "string" ? [value.toLowerCase()] : [];
    case "group":
      return isContentRecord(value) ? collectIds(field.fields, value) : [];
    case "repeat":
      return Array.isArray(value)
        ? value.flatMap((item) =>
            isContentRecord(item) ? collectIds(field.fields, item) : [],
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

const collectIds = (
  fields: readonly FieldDefinition[],
  content: PageModuleContent,
): string[] =>
  fields.flatMap((field) => {
    if (!Object.hasOwn(content, field.key)) return [];

    const value = content[field.key];

    return value === undefined ? [] : collectFieldIds(field, value);
  });

/** 項目定義と中身から、参照している画像の ID(小文字・重複無し)を集める。 */
export const collectContentImageIds = (
  fields: readonly FieldDefinition[],
  content: PageModuleContent,
): string[] => [...new Set(collectIds(fields, content))];

/** 画像解決の入力。 */
export type ResolveContentImagesInput = {
  /** 項目の定義。 */
  readonly fields: readonly FieldDefinition[];
  /** 置き換える前の中身。 */
  readonly content: PageModuleContent;
  /** 画像の ID(小文字)を公開用の値へ変える関数。 */
  readonly resolve: (id: string) => PublishedImageValue;
};

/** 1項目の値を解決するための引数。 */
type FieldResolution = {
  /** 置き換える前の値。 */
  readonly value: ContentValue;
  /** 画像の ID(小文字)を公開用の値へ変える関数。 */
  readonly resolve: (id: string) => PublishedImageValue;
};

const resolveFieldValue = (
  field: FieldDefinition,
  { value, resolve }: FieldResolution,
): ContentValue => {
  switch (field.type) {
    case "image":
      return typeof value === "string" ? resolve(value.toLowerCase()) : value;
    case "group":
      return isContentRecord(value)
        ? resolveContentImages({
            fields: field.fields,
            content: value,
            resolve,
          })
        : value;
    case "repeat":
      return Array.isArray(value)
        ? value.map((item) =>
            isContentRecord(item)
              ? resolveContentImages({
                  fields: field.fields,
                  content: item,
                  resolve,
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

/** 元のオブジェクトを変えずに、中身にある画像の項目を公開用の値へ置き換えた新しいオブジェクトを返す。 */
export const resolveContentImages = ({
  fields,
  content,
  resolve,
}: ResolveContentImagesInput): PageModuleContent => {
  const result: PageModuleContent = { ...content };

  for (const field of fields) {
    if (!Object.hasOwn(content, field.key)) continue;

    const value = content[field.key];

    if (value === undefined) continue;

    result[field.key] = resolveFieldValue(field, { value, resolve });
  }

  return result;
};
