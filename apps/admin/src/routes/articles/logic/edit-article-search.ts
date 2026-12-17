/** 編集の画面の、URL の検索パラメーター。 */
export type EditArticleSearch = {
  /** プレビューを出しているか。 */
  readonly preview?: true;
};

/** URL の検索パラメーターから、プレビューを出しているかを読む。 */
export const editArticleSearch = ({
  preview,
}: Partial<Record<"preview", unknown>>): EditArticleSearch =>
  preview === true ? { preview } : {};
