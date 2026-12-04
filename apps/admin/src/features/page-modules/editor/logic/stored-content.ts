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

/** 同じ種類の定義に対する互換性判定を使い回す関数を作る。 */
export const createStoredContentCheck = (
  content: PageModuleContent | undefined,
): ((fields: readonly FieldDefinition[]) => boolean) => {
  const checked = new WeakMap<readonly FieldDefinition[], boolean>();

  return (fields) => {
    if (content === undefined) return true;

    const known = checked.get(fields);

    if (known !== undefined) return known;

    const usable = canEditStoredContent(fields, content);

    checked.set(fields, usable);

    return usable;
  };
};
