import type { z } from "zod";

import { listedArticleFields } from "./article-values";

/** 公開中・非公開の記事に足りないか、書式の合わないフィールド。 */
export const incompleteArticleField = listedArticleFields
  .keyof()
  .describe("公開中・非公開の記事に足りないか、書式の合わないフィールド。");

/** 公開中・非公開の記事に足りないか、書式の合わないフィールドの型。 */
export type IncompleteArticleField = z.output<typeof incompleteArticleField>;

/** 公開中か非公開の記事の形で確かめる前の、slug・タイトル・日時。 */
export type ListedFieldsInput = Record<IncompleteArticleField, string | null>;

type CompleteFields = {
  /** どの結果か。 */
  readonly _tag: "Complete";
  /** 形を確かめた slug・タイトル・日時。 */
  readonly values: z.output<typeof listedArticleFields>;
};

type IncompleteFields = {
  /** どの結果か。 */
  readonly _tag: "Incomplete";
  /** 足りないか、書式の合わないフィールド。 */
  readonly fields: IncompleteArticleField[];
};

/** slug・タイトル・日時を、公開中か非公開の記事の形で確かめた結果。 */
export type ListedFieldsCheck = CompleteFields | IncompleteFields;

/** slug・タイトル・日時を、公開中か非公開の記事の形で確かめる。 */
export const checkListedFields = (
  input: ListedFieldsInput,
): ListedFieldsCheck => {
  const parsed = listedArticleFields.safeParse(input);

  if (parsed.success) {
    return { _tag: "Complete", values: parsed.data };
  }

  const failed = new Set(parsed.error.issues.map(({ path }) => path[0]));

  return {
    _tag: "Incomplete",
    fields: incompleteArticleField.options.filter((field) => failed.has(field)),
  };
};
