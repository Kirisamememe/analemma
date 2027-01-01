import type { z } from "zod";

import type { FieldDefinition } from "../kinds/field-definition";

type WithoutKey<T> = T extends unknown ? Omit<T, "key"> : never;

/** キーを除いた、フィールドの定義。 */
export type FieldMeta = WithoutKey<FieldDefinition>;

/** フィールドのキーごとの、値のスキーマ。 */
export type FieldShape = Readonly<Record<string, z.ZodType>>;

const metas = new WeakMap<z.ZodType, FieldMeta>();

/** フィールドの関数で作った値のスキーマに、フィールドの定義を結びつける。 */
export const registerField = <Schema extends z.ZodType>(
  schema: Schema,
  meta: FieldMeta,
): Schema => {
  metas.set(schema, meta);

  return schema;
};

/** フィールドの関数で作った値のスキーマから、結びつけたフィールドの定義を読む。 */
export const readFieldMeta = (schema: z.ZodType): FieldMeta => {
  const meta = metas.get(schema);

  if (meta === undefined) {
    throw new Error(
      "フィールドには、@analemma/client のフィールドの関数で作ったスキーマだけを使える",
    );
  }

  return meta;
};
