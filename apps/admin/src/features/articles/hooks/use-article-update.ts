import { useToast } from "@analemma/ui/primitives/overlays";

import { useApiMutation } from "@/api/server-state/server-state";
import type {
  ServerErrorStore,
  UncommittedInputStore,
} from "@/components/forms";
import { toUpdateProblems } from "@/features/articles/logic/update-problems";
import type { ArticleSession } from "@/features/articles/saving/create-article-session";
import { useTranslate } from "@/i18n/use-translate";

type Options = {
  /** 書きかけを持つ、編集の作業。 */
  readonly session: Pick<ArticleSession, "update">;
  /** 記事情報の欄に出す誤り。 */
  readonly problems: Pick<ServerErrorStore, "replace" | "clearAll">;
  /** 記事情報の日時の入力の途中かどうか。 */
  readonly uncommittedInputs: Pick<UncommittedInputStore, "hasAny">;
  /** 記事情報の欄の誤りで止まったときに呼ぶ関数。 */
  readonly onRefused?: (() => void) | undefined;
};

const FAILURE_TOAST_ID = "article-update";

/** 公開中・非公開の記事に今の書きかけを書き、止まった理由を記事情報の欄か Toast で知らせる操作を返す。 */
export const useArticleUpdate = ({
  session,
  problems,
  uncommittedInputs,
  onRefused,
}: Options) => {
  const t = useTranslate();
  const toast = useToast();

  const sending = useApiMutation({
    send: session.update,
    onSuccess: (outcome) => {
      if (outcome._tag === "Saved") {
        toast.show({ tone: "success", message: t("articles.editor.updated") });

        return;
      }

      const refused = toUpdateProblems(outcome); // 古い内容で断られたときは、編集の作業が最新で開き直す

      if (refused === undefined) return;

      problems.replace(
        Object.fromEntries(
          Object.entries(refused).map(([field, key]) => [field, t(key)]),
        ),
      );
      onRefused?.();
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
      problems.clearAll(); // 前に止まったときの誤りを残さない

      if (uncommittedInputs.hasAny()) {
        onRefused?.(); // 日時の欄が自分で誤りを出しているので、確定している前の日時では送らない

        return;
      }

      sending.mutate();
    },
  };
};
