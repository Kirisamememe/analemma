import type { ApiClient, ApiOutputs } from "@/api/api-types";
import { callApi } from "@/api/call-api";
import { toNewArticleInput } from "@/features/articles/logic/new-article";

/** 新規記事を作った結果。 */
export type NewArticleResult =
  | {
      /** 作れた結果。 */
      readonly _tag: "Created";
      /** 作った記事。 */
      readonly article: ApiOutputs["admin"]["articles"]["create"];
    }
  | {
      /** slug が重なり、作り直しても作れなかった結果。 */
      readonly _tag: "SlugTaken";
    };

type Options = {
  /** 作る時刻。 */
  readonly now: Date;
  /** 記事のタイトル。 */
  readonly title: string;
  /** slug の末尾につける乱数を作る関数。 */
  readonly suffix: () => string;
};

const MAX_ATTEMPTS = 2;

/** 初期値で新規の下書きを作る。 */
export const createNewArticle = async (
  api: ApiClient,
  { now, title, suffix }: Options,
): Promise<NewArticleResult> => {
  const attempt = async (remaining: number): Promise<NewArticleResult> => {
    const result = await callApi(
      api.admin.articles.create(
        toNewArticleInput({ now, title, suffix: suffix() }),
      ),
      ["SLUG_TAKEN"],
    );

    if (result._tag === "Succeeded") {
      return { _tag: "Created", article: result.data };
    }

    return remaining > 1 ? attempt(remaining - 1) : { _tag: "SlugTaken" };
  };

  return attempt(MAX_ATTEMPTS);
};
