import type { ApiInputs } from "@/api/api-types";

/** 新規記事を作る API への入力。 */
export type NewArticleInput = ApiInputs["admin"]["articles"]["create"];

/** 新規記事の初期値を作るのに使う値。 */
export type NewArticleOptions = {
  /** 作る時刻。 */
  readonly now: Date;
  /** 記事のタイトル。 */
  readonly title: string;
  /** slug の末尾につける乱数。 */
  readonly suffix: string;
};

const pad = (value: number, length: number): string =>
  String(value).padStart(length, "0");

const toDateStamp = (date: Date): string =>
  `${pad(date.getFullYear(), 4)}${pad(date.getMonth() + 1, 2)}${pad(date.getDate(), 2)}`;

/** 新規記事の初期値を作る。 */
export const toNewArticleInput = ({
  now,
  title,
  suffix,
}: NewArticleOptions): NewArticleInput => ({
  slug: `${toDateStamp(now)}-${suffix}`,
  title,
  datetime: now.toISOString(),
  coverImageId: null,
  summary: null,
  body: `# ${title}\n`,
});
