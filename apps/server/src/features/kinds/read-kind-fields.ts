import { type FieldDefinition, fieldDefinitions } from "@analemma/contract";

/** DB の JSONB から読んだフィールドの定義を、検査して型を付ける。 */
export const readKindFields = (value: unknown): FieldDefinition[] =>
  fieldDefinitions.parse(value);
