import { useToast } from "@analemma/ui/primitives/overlays";

import { useApiMutation } from "@/api/server-state/server-state";
import { toUpdateProblems } from "@/features/articles/logic/update-problems";
import type { ArticleSession } from "@/features/articles/saving/create-article-session";
import { useTranslate } from "@/i18n/use-translate";

type Options = {
  /** 書きかけを持つ、編集の作業。 */
  readonly session: Pick<ArticleSession, "update">;
  /** 記事情報の欄の名前ごとの誤りの知らせを受け取る関数。 */
  readonly onRefused: (errors: Readonly<Record<string, string>>) => void;
};

const FAILURE_TOAST_ID = "article-update";

/** 公開中・非公開の記事に今の書きかけを書き、止まった理由を記事情報の欄か Toast で知らせる操作を返す。 */
export const useArticleUpdate = ({ session, onRefused }: Options) => {
  const t = useTranslate();
  const toast = useToast();

  const sending = useApiMutation({
    send: session.update,
    onSuccess: (outcome) => {
      if (outcome._tag === "Saved") {
        toast.show({ tone: "success", message: t("articles.editor.updated") });

        return;
      }

      const problems = toUpdateProblems(outcome); // 古い内容で断られたときは、編集の作業が最新で開き直す

      if (problems === undefined) return;

      onRefused(
        Object.fromEntries(
          Object.entries(problems).map(([field, key]) => [field, t(key)]),
        ),
      );
    },
    onError: () => {
      toast.show({
        id: FAILURE_TOAST_ID,
        tone: "danger",
        message: t("articles.editor.updateFailed"),
      });
    },
  });

  return {
    isPending: sending.isPending,
    update: () => {
      toast.close(FAILURE_TOAST_ID);
      sending.mutate();
    },
  };
};
