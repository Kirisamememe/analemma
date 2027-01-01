import type { FieldDefinition } from "../kinds/field-definition";
import { type FieldShape, readFieldMeta } from "./field-registry";

/** フィールドのキーごとの値のスキーマを、CMS に送るフィールドの定義の配列にする。 */
export const toFieldDefinitions = (shape: FieldShape): FieldDefinition[] => {
  if (Object.getOwnPropertySymbols(shape).length > 0) {
    throw new Error("フィールドのキーには、symbol でなく文字列を使う");
  }

  return Object.entries(shape).map(([key, schema]) => ({
    key,
    ...readFieldMeta(schema),
  }));
};
