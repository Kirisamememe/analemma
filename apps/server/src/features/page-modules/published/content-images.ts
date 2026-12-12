import type { ContractOutputs, PublishedImageValue } from "@analemma/contract";

import type { StoredFieldShape } from "@/features/kinds/read-kind-fields";

type PageModuleContent =
  ContractOutputs["public"]["pageModules"]["get"]["content"];
type ContentValue = PageModuleContent[string];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isContentRecord = (value: ContentValue): value is PageModuleContent =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const collectFieldIds = (field: StoredFieldShape, value: unknown): string[] => {
  switch (field.type) {
    case "image":
      return typeof value === "string" ? [value.toLowerCase()] : [];
    case "group":
      return collectIds(field.fields, value);
    case "repeat":
      return Array.isArray(value)
        ? value.flatMap((item: unknown) => collectIds(field.fields, item))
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
  fields: readonly StoredFieldShape[],
  content: unknown,
): string[] => {
  if (!isRecord(content)) return [];

  return fields.flatMap((field) =>
    Object.hasOwn(content, field.key)
      ? collectFieldIds(field, content[field.key])
      : [],
  );
};

/** 保存済みの項目定義と中身から、参照している画像の ID(小文字・重複無し)を集める。 */
export const collectContentImageIds = (
  fields: readonly StoredFieldShape[],
  content: unknown,
): string[] => [...new Set(collectIds(fields, content))];

/** 画像解決の入力。 */
export type ResolveContentImagesInput = {
  /** 保存済みの項目の形。 */
  readonly fields: readonly StoredFieldShape[];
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
  field: StoredFieldShape,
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
