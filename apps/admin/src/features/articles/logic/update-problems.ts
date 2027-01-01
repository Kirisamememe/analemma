import type {
  PublishOutcome,
  UpdateOutcome,
} from "@/features/articles/saving/create-article-session";

/** 記事情報の欄に出すエラーの翻訳キー。 */
type ProblemKey =
  | "articles.editor.problem.slug"
  | "articles.editor.problem.title"
  | "articles.editor.problem.datetime"
  | "articles.editor.problem.slugTaken";

/** 記事情報の欄の名前ごとの、エラーの翻訳キー。 */
export type UpdateProblems = Readonly<Record<string, ProblemKey>>;

const INCOMPLETE = {
  slug: "articles.editor.problem.slug",
  title: "articles.editor.problem.title",
  datetime: "articles.editor.problem.datetime",
} as const;

/** 「更新」か公開の結果から、記事情報の欄に出すエラーを取り出す(欄のエラーで止まったのでなければ undefined)。 */
export const toUpdateProblems = (
  outcome: UpdateOutcome | PublishOutcome,
): UpdateProblems | undefined => {
  if (outcome._tag === "SlugTaken") {
    return { slug: "articles.editor.problem.slugTaken" };
  }

  if (outcome._tag !== "Incomplete") return undefined;

  return Object.fromEntries(
    outcome.fields.map((field) => [field, INCOMPLETE[field]]),
  );
};

/** 記事情報の欄の名前ごとのエラーの翻訳キーを、欄に出す文にする。 */
export const toProblemMessages = (
  problems: UpdateProblems,
  translate: (key: ProblemKey) => string,
): Readonly<Record<string, string>> =>
  Object.fromEntries(
    Object.entries(problems).map(([field, key]) => [field, translate(key)]),
  );
