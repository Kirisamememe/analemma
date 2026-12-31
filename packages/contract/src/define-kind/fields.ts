import { z } from "zod";

import {
  type PublishedArticleSummary,
  publishedArticleSummary,
} from "../articles/public-articles";
import {
  type PublishedImageValue,
  imageId,
  publishedImageValue,
} from "../images/image-values";
import {
  booleanValue,
  dateValue,
  longTextValue,
  numberValue,
  REPEAT_MAX_ITEMS,
  textValue,
  urlValue,
} from "../kinds/content-values";
import type { FieldDefinition } from "../kinds/field-definition";
import { tagId } from "../tags/tag-values";
import {
  registerField,
  type FieldShape,
  readFieldMeta,
} from "./field-registry";
import { toFieldDefinitions } from "./to-field-definitions";

/** フィールドの関数に渡す、管理画面に出すラベル。 */
export type FieldOptions = {
  /** 管理画面のフォームに出す、フィールドのラベル。 */
  readonly label: string;
};

type ScalarType = Exclude<
  FieldDefinition["type"],
  "boolean" | "group" | "repeat" | "select"
>;

const defineScalar =
  <Schema extends z.ZodType>(type: ScalarType, value: Schema) =>
  ({ label }: FieldOptions): Schema =>
    registerField(value.clone(), { type, label, optional: false });

/** 1行のテキストのフィールド。 */
export const text = defineScalar("text", textValue);

/** 改行を含められる、長いテキストのフィールド。 */
export const longText = defineScalar("longText", longTextValue);

/** 数値のフィールド。 */
export const number = defineScalar("number", numberValue);

/** 真偽値のフィールドの、ラベルと既定値。 */
export type BooleanOptions = FieldOptions & {
  /** 新しいページと、値の無いページで使う値(省くと false)。 */
  readonly default?: boolean;
};

/** 真偽値のフィールド。 */
export const boolean = ({ label, default: initial = false }: BooleanOptions) =>
  registerField(booleanValue.default(initial), {
    type: "boolean",
    label,
    default: initial,
  });

/** 日付(`YYYY-MM-DD`)のフィールド。 */
export const date = defineScalar("date", dateValue);

/** http か https の URL のフィールド。 */
export const url = defineScalar("url", urlValue);

/** 画像1枚のフィールド。 */
export const image = defineScalar(
  "image",
  publishedImageValue.or(
    imageId.transform((): PublishedImageValue => ({ available: false })),
  ),
);

/** 固定タグを1つ選び、そのタグが付いた公開中の記事を集めるフィールド。 */
export const articleCollection = defineScalar(
  "articleCollection",
  z
    .array(publishedArticleSummary)
    .or(tagId.transform((): PublishedArticleSummary[] => [])),
);

/** 選択肢の1つ。 */
export type SelectOption<Value extends string> = {
  /** 中身に入る値。 */
  readonly value: Value;
  /** 管理画面に出すラベル。 */
  readonly label: string;
};

/** 選択肢から1つを選ぶフィールドの、ラベルと選択肢。 */
export type SelectOptions<Value extends string> = {
  /** 管理画面のフォームに出す、フィールドのラベル。 */
  readonly label: string;
  /** 選べる値と、そのラベル。 */
  readonly options: readonly SelectOption<Value>[];
};

/** 選択肢から1つを選ぶフィールド。 */
export const select = <const Value extends string>({
  label,
  options,
}: SelectOptions<Value>) =>
  registerField(z.enum(options.map(({ value }) => value)), {
    type: "select",
    label,
    optional: false,
    options: options.map((option) => ({
      value: option.value,
      label: option.label,
    })),
  });

/** グループと繰り返しのフィールドの、ラベルと中のフィールド。 */
export type NestedOptions<Shape extends FieldShape> = {
  /** 管理画面のフォームに出す、フィールドのラベル。 */
  readonly label: string;
  /** 中に並べるフィールド。 */
  readonly fields: Shape;
};

/** いくつかのフィールドをまとめた、グループのフィールド。 */
export const group = <const Shape extends FieldShape>({
  fields,
  label,
}: NestedOptions<Shape>) => {
  const shape = { ...fields };

  return registerField(z.object(shape), {
    type: "group",
    label,
    optional: false,
    fields: toFieldDefinitions(shape),
  });
};

/** グループを並べた、繰り返しのフィールド。 */
export const repeat = <const Shape extends FieldShape>({
  fields,
  label,
}: NestedOptions<Shape>) => {
  const shape = { ...fields };

  return registerField(z.array(z.object(shape)).max(REPEAT_MAX_ITEMS), {
    type: "repeat",
    label,
    optional: false,
    fields: toFieldDefinitions(shape),
  });
};

/** フィールドを、値を省けるフィールドにする。 */
export const optional = <Schema extends z.ZodType>(
  schema: Extract<z.output<Schema>, boolean> extends never ? Schema : never,
): z.ZodOptional<Schema> => {
  const meta = readFieldMeta(schema);

  if (meta.type === "boolean") {
    throw new Error(
      "真偽値のフィールドには optional を指定できない。3つ目の状態が要るなら select を使う",
    );
  }

  return registerField(schema.optional(), { ...meta, optional: true });
};
