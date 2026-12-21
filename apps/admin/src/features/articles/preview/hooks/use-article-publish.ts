import { useToast } from "@analemma/ui/primitives/overlays";

import { useApiCache, useApiMutation } from "@/api/server-state/server-state";
import type { ServerErrorStore } from "@/components/forms";
import {
  toProblemMessages,
  toUpdateProblems,
} from "@/features/articles/logic/update-problems";
import type { ArticleSession } from "@/features/articles/saving/create-article-session";
import { useTranslate } from "@/i18n/use-translate";
import {
  ARTICLES_QUERY_KEY,
  DRAFTS_QUERY_KEY,
} from "@/queries/article-list-keys";

/** 公開する記事と、書きかけを持つもの。 */
export type PublishTarget = {
  /** 知らせに出す記事のタイトル。 */
  readonly title: string;
  /** 書きかけを持つ、編集の作業。 */
  readonly session: Pick<ArticleSession, "publish">;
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
  title,
  session,
  problems,
  onPublished,
}: PublishTarget) => {
  const t = useTranslate();
  const toast = useToast();
  const { refresh } = useApiCache();

  const fail = (message: string): void => {
    toast.show({ id: FAILURE_TOAST_ID, tone: "danger", message });
  };

  const refreshLists = (): void => {
    void refresh(ARTICLES_QUERY_KEY);
    void refresh(DRAFTS_QUERY_KEY);
  };

  const publication = useApiMutation({
    send: session.publish,
    onSuccess: (outcome) => {
      if (outcome._tag === "Published" || outcome._tag === "NotFound") {
        refreshLists();
      }

      if (outcome._tag === "Published") {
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

      problems.replace(toProblemMessages(refused, t));
    },
    onError: () => {
      refreshLists(); // 公開できてから応答だけが失敗したときも、一覧を合わせる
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
