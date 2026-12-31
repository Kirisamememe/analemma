import { z } from "zod";

import { type KindDefinition, kindDefinition } from "../kinds/kind-definition";
import type { FieldShape } from "./field-registry";
import { toFieldDefinitions } from "./to-field-definitions";

/** 種類の名前・ラベル・フィールド。 */
export type KindOptions<Name extends string, Shape extends FieldShape> = {
  /** 種類の名前(kebab-case)。 */
  readonly name: Name;
  /** 管理画面に出す、種類のラベル。 */
  readonly label: string;
  /** フォームに並べる順のフィールド。 */
  readonly fields: Shape;
};

/** 公開サイトで定義した、ページモジュールの種類。 */
export type Kind<Name extends string, Shape extends FieldShape> = {
  /** 種類の名前。 */
  readonly name: Name;
  /** CMS に送る、種類の定義。 */
  readonly definition: KindDefinition;
  /** ページモジュールの中身を検査し、型を付けるスキーマ。 */
  readonly content: z.ZodObject<{ -readonly [Key in keyof Shape]: Shape[Key] }>;
};

/** どの種類でも受け取る関数のための、種類の型。 */
export type AnyKind = {
  /** 種類の名前。 */
  readonly name: string;
  /** CMS に送る、種類の定義。 */
  readonly definition: KindDefinition;
  /** ページモジュールの中身を検査し、型を付けるスキーマ。 */
  readonly content: z.ZodType<Record<string, unknown>>;
};

/** 種類の定義から推論した、ページモジュールの中身の型。 */
export type KindContent<K extends AnyKind> = z.output<K["content"]>;

/** ページモジュールの種類を定義する。 */
export const defineKind = <
  const Name extends string,
  const Shape extends FieldShape,
>({
  fields,
  label,
  name,
}: KindOptions<Name, Shape>): Kind<Name, Shape> => {
  const shape = { ...fields };

  return {
    name,
    definition: kindDefinition.parse({
      name,
      label,
      fields: toFieldDefinitions(shape),
    }),
    content: z.object(shape),
  };
};
