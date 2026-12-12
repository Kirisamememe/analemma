import { type FieldDefinition, fieldDefinitions } from "@analemma/contract";

type ScalarFieldType = Exclude<FieldDefinition["type"], "group" | "repeat">;

/** 保存済みの項目定義から、公開時の画像解決に必要なキーと型だけを取り出した形。 */
export type StoredFieldShape =
  | {
      /** 項目のキー。 */
      readonly key: string;
      /** 入れ子を持たない項目の型。 */
      readonly type: ScalarFieldType;
    }
  | {
      /** 項目のキー。 */
      readonly key: string;
      /** 入れ子を持つ項目の型。 */
      readonly type: "group" | "repeat";
      /** 中に並べる項目の形。 */
      readonly fields: readonly StoredFieldShape[];
    };

const SCALAR_FIELD_TYPES: Readonly<Record<ScalarFieldType, true>> = {
  text: true,
  longText: true,
  number: true,
  boolean: true,
  date: true,
  image: true,
  url: true,
  select: true,
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isScalarFieldType = (value: string): value is ScalarFieldType =>
  Object.hasOwn(SCALAR_FIELD_TYPES, value);

/** DB の JSONB から読んだ項目の定義を、検査して型を付ける。 */
export const readKindFields = (value: unknown): FieldDefinition[] =>
  fieldDefinitions.parse(value);

/** 保存済みの項目定義から、旧定義との互換を保ちつつキー・型・入れ子構造だけを読む。 */
export const readStoredFieldShapes = (value: unknown): StoredFieldShape[] => {
  if (!Array.isArray(value)) {
    throw new TypeError("項目の定義が配列ではない");
  }

  return value.map((field: unknown): StoredFieldShape => {
    if (!isRecord(field)) {
      throw new TypeError("項目の定義がオブジェクトではない");
    }

    const { key, type, fields: nested } = field;

    if (typeof key !== "string" || typeof type !== "string") {
      throw new TypeError("項目のキーと型が必要");
    }

    if (type === "group" || type === "repeat") {
      return { key, type, fields: readStoredFieldShapes(nested) };
    }

    if (isScalarFieldType(type)) {
      return { key, type };
    }

    throw new TypeError(`未知の項目の型: ${type}`);
  });
};
