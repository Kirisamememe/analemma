import {
  type FieldDefinition,
  type PageModuleContent,
  toContentSchema,
} from "@analemma/contract";

/** 取得済みの種類の定義で、保存した中身を編集できるかを確かめる。 */
export const canEditStoredContent = (
  fields: readonly FieldDefinition[],
  content: PageModuleContent | undefined,
): boolean => {
  if (content === undefined) return true;

  const result = toContentSchema({ fields, unknownKeys: "keep" }).safeParse(
    content,
    { reportInput: true },
  );

  return (
    result.success ||
    result.error.issues.every((issue) => issue.input === undefined)
  );
};
