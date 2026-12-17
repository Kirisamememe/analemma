import type { ArticleStatus } from "@analemma/contract";

import type { ArticlePublication } from "@/features/articles/queries/publish-edited-article";
import type {
  ArticleSession,
  UpdateOutcome,
} from "@/features/articles/saving/create-article-session";

/** 書きかけを server に書いてから公開した結果。 */
export type PublishOutcome =
  | ArticlePublication
  | Exclude<UpdateOutcome, Readonly<Record<"_tag", "Saved">>>
  | Readonly<Record<"_tag", "NotSaved">>;

/** 公開するときに使うもの。 */
export type PublishEditsOptions = {
  /** 開いたときの、記事の公開状態。 */
  readonly status: ArticleStatus;
  /** 書きかけを持つ、編集の作業。 */
  readonly session: Pick<ArticleSession, "settle" | "hasUnsent" | "update">;
  /** server に保存してある内容で公開する関数。 */
  readonly publish: () => Promise<ArticlePublication>;
};

/** 今の書きかけを server に書き終えてから公開し、書けなければ公開しない。 */
export const publishEdits = async ({
  status,
  session,
  publish,
}: PublishEditsOptions): Promise<PublishOutcome> => {
  if (status === "draft") {
    const settled = await session.settle();

    if (settled !== "Saved") {
      return { _tag: settled === "Failed" ? "NotSaved" : "Stale" };
    }
  } else if (session.hasUnsent.get()) {
    const updated = await session.update();

    if (updated._tag !== "Saved") return updated;
  }

  return publish();
};
