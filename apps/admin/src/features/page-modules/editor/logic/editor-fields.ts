import type { FieldDefinition } from "@analemma/contract";

/** 2つの項目の定義が同じ内容かを返す。 */
export const sameFieldDefinitions = (
  a: readonly FieldDefinition[],
  b: readonly FieldDefinition[],
): boolean => a === b || JSON.stringify(a) === JSON.stringify(b);
