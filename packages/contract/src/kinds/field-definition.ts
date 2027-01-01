import { z } from "zod";

import { checkText, SINGLE_LINE } from "../text-rules";

const MAX_FIELDS = 100;

const isUnique = (values: readonly string[]): boolean =>
  new Set(values).size === values.length;

/** 管理画面に出す、種類・フィールド・選択肢のラベル。 */
export const displayLabel = checkText(
  z.string().trim().min(1).max(100),
  SINGLE_LINE,
).describe("管理画面に出すラベル。");

/** フィールドのキーで、中身のオブジェクトのキーになるもの。 */
export const fieldKey = z
  .string()
  .max(64)
  .regex(/^[A-Za-z][A-Za-z0-9]*$/v, {
    error: "英字で始め、英字と数字だけで書く",
  })
  .refine((key) => !(key in Object.prototype), {
    error: "constructor など、オブジェクトが元から持つ名前は使えない",
  })
  .describe("中身のオブジェクトのキー。");

const selectOption = z.object({
  value: checkText(z.string().min(1).max(100), SINGLE_LINE).describe(
    "中身に入る値。",
  ),
  label: displayLabel,
});

const common = {
  key: fieldKey,
  label: displayLabel,
  optional: z.boolean().default(false).describe("値を省けるか。"),
};

const textField = z.object({ ...common, type: z.literal("text") });
const longTextField = z.object({ ...common, type: z.literal("longText") });
const numberField = z.object({ ...common, type: z.literal("number") });

const booleanField = z.object({
  key: fieldKey,
  label: displayLabel,
  type: z.literal("boolean"),
  default: z
    .boolean()
    .default(false)
    .describe("新しいページと、値の無いページで使う値。"),
  optional: z
    .never({
      error:
        "真偽値のフィールドには optional を指定できない。3つ目の状態が要るなら select を使う",
    })
    .optional(),
});

const dateField = z.object({ ...common, type: z.literal("date") });
const urlField = z.object({ ...common, type: z.literal("url") });

const imageField = z.object({ ...common, type: z.literal("image") });

const articleCollectionField = z.object({
  ...common,
  type: z.literal("articleCollection"),
});

const selectField = z.object({
  ...common,
  type: z.literal("select"),
  options: z
    .array(selectOption)
    .min(1)
    .max(MAX_FIELDS)
    .refine((options) => isUnique(options.map(({ value }) => value)), {
      error: "選択肢の値が重複している",
    }),
});

const commonFields = z.object(common);

type ScalarField = z.output<
  | typeof textField
  | typeof longTextField
  | typeof numberField
  | typeof booleanField
  | typeof dateField
  | typeof imageField
  | typeof articleCollectionField
  | typeof urlField
  | typeof selectField
>;

type ScalarFieldInput = z.input<
  | typeof textField
  | typeof longTextField
  | typeof numberField
  | typeof booleanField
  | typeof dateField
  | typeof imageField
  | typeof articleCollectionField
  | typeof urlField
  | typeof selectField
>;

/** 検査した、フィールドの定義。 */
export type FieldDefinition =
  | ScalarField
  | (z.output<typeof commonFields> & {
      /** フィールドの型。 */
      readonly type: "group" | "repeat";
      /** 中に並べるフィールドの定義。 */
      readonly fields: readonly FieldDefinition[];
    });

/** 送る前の、フィールドの定義。 */
export type FieldDefinitionInput =
  | ScalarFieldInput
  | (z.input<typeof commonFields> & {
      /** フィールドの型。 */
      readonly type: "group" | "repeat";
      /** 中に並べるフィールドの定義。 */
      readonly fields: readonly FieldDefinitionInput[];
    });

const groupField = z.object({
  ...common,
  type: z.literal("group"),
  get fields() {
    return nestedFields;
  },
});

const repeatField = z.object({
  ...common,
  type: z.literal("repeat"),
  get fields() {
    return nestedFields;
  },
});

/** 種類の中の、1つのフィールドの定義。 */
const fieldDefinition: z.ZodType<FieldDefinition, FieldDefinitionInput> =
  z.discriminatedUnion("type", [
    textField,
    longTextField,
    numberField,
    booleanField,
    dateField,
    urlField,
    imageField,
    articleCollectionField,
    selectField,
    groupField,
    repeatField,
  ]);

const nestedFields: z.ZodType<
  readonly FieldDefinition[],
  readonly FieldDefinitionInput[]
> = z
  .array(fieldDefinition)
  .min(1)
  .max(MAX_FIELDS)
  .refine((fields) => isUnique(fields.map(({ key }) => key)), {
    error: "フィールドのキーが重複している",
  });

/** 種類の直下に並べるフィールドの定義。 */
export const fieldDefinitions = z
  .array(fieldDefinition)
  .max(MAX_FIELDS)
  .refine((fields) => isUnique(fields.map(({ key }) => key)), {
    error: "フィールドのキーが重複している",
  })
  .describe("フォームに並べる順の、フィールドの定義。");
