import type { ArticleStatus } from "@analemma/contract";
import { useToast } from "@analemma/ui/primitives/overlays";

import { useAppContext } from "@/api/app-context";
import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import type { ServerErrorStore } from "@/components/forms";
import { toUpdateProblems } from "@/features/articles/logic/update-problems";
import {
  ARTICLES_QUERY_KEY,
  DRAFTS_QUERY_KEY,
} from "@/features/articles/queries/articles-query";
import { publishEditedArticle } from "@/features/articles/queries/publish-edited-article";
import { publishEdits } from "@/features/articles/queries/publish-edits";
import type { ArticleSession } from "@/features/articles/saving/create-article-session";
import { useTranslate } from "@/i18n/use-translate";

/** 公開する記事と、書きかけを持つもの。 */
export type PublishTarget = {
  /** 記事の ID。 */
  readonly id: string;
  /** 開いたときの、記事の公開状態。 */
  readonly status: ArticleStatus;
  /** 知らせに出す記事のタイトル。 */
  readonly title: string;
  /** 書きかけを持つ、編集の作業。 */
  readonly session: Pick<ArticleSession, "settle" | "hasUnsent" | "update">;
  /** 記事情報の欄に出す誤り。 */
  readonly problems: Pick<ServerErrorStore, "replace" | "clearAll">;
  /** 公開できた後に、ほかの画面へ移る関数。 */
  readonly onPublished: () => void;
};

const FAILURE_TOAST_ID = "article-publish";

const FAILURES = {
  NotSaved: "articles.preview.notSaved",
  NotFound: "articles.editor.gone",
} as const;

/** 下書きか非公開の記事を、今の書きかけで公開し、止まった理由を記事情報の誤りか Toast で知らせる操作を返す。 */
export const useArticlePublish = ({
  id,
  status,
  title,
  session,
  problems,
  onPublished,
}: PublishTarget) => {
  const t = useTranslate();
  const toast = useToast();
  const { api } = useAppContext();
  const { refresh } = useApiCache();

  const fail = (message: string): void => {
    toast.show({ id: FAILURE_TOAST_ID, tone: "danger", message });
  };

  const publication = useApiMutation({
    send: () =>
      publishEdits({
        status,
        session,
        publish: () => publishEditedArticle(api, id),
      }),
    onSuccess: (outcome) => {
      if (outcome._tag === "Published") {
        void refresh(ARTICLES_QUERY_KEY);
        void refresh(DRAFTS_QUERY_KEY);
        toast.show({
          tone: "success",
          message: t("articles.publishDone", { title }),
        });
        onPublished();

        return;
      }

      if (outcome._tag === "NotSaved" || outcome._tag === "NotFound") {
        fail(t(FAILURES[outcome._tag]));

        return;
      }

      const refused = toUpdateProblems(outcome); // 古い内容で断られたときは、編集の作業が最新で開き直す

      if (refused === undefined) return;

      problems.replace(
        Object.fromEntries(
          Object.entries(refused).map(([field, key]) => [field, t(key)]),
        ),
      );
    },
    onError: () => {
      fail(t("articles.publicationFailed", { title }));
    },
  });

  return {
    isPending: publication.isPending,
    publish: () => {
      toast.close(FAILURE_TOAST_ID);
      problems.clearAll();
      publication.mutate();
    },
  };
};
