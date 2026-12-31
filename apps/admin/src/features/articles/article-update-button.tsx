import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";

import type {
  ServerErrorStore,
  UncommittedInputStore,
} from "@/components/forms";
import { useArticleUpdate } from "@/features/articles/hooks/use-article-update";
import { useValueStore } from "@/features/articles/hooks/use-value-store";
import type { ArticleSession } from "@/features/articles/saving/create-article-session";
import { useTranslate } from "@/i18n/use-translate";

/** 「更新」のボタンに渡す値。 */
type Props = {
  /** 書きかけを持つ `ArticleSession`。 */
  session: Pick<ArticleSession, "update" | "hasUnsent">;
  /** 記事情報の欄に出すエラー。 */
  problems: Pick<ServerErrorStore, "replace" | "clearAll">;
  /** 記事情報の日時の入力の途中かどうか。 */
  uncommittedInputs: Pick<UncommittedInputStore, "hasAny">;
  /** 記事情報に足りないものがあり、更新できないか。 */
  isBlocked?: boolean;
  /** 記事情報の欄のエラーで止まったときに呼ぶ関数。 */
  onRefused?: () => void;
};

/** 公開中・非公開の記事に、今の書きかけを書くボタン。 */
export const ArticleUpdateButton = ({
  session,
  problems,
  uncommittedInputs,
  isBlocked = false,
  onRefused,
}: Props): ReactNode => {
  const t = useTranslate();

  const { isPending, update } = useArticleUpdate({
    session,
    problems,
    uncommittedInputs,
    onRefused,
  });

  const hasUnsent = useValueStore(session.hasUnsent);

  return (
    <Button
      isDisabled={isBlocked || !hasUnsent}
      isPending={isPending}
      pendingLabel={t("articles.editor.updating")}
      size="sm"
      tone="primary"
      onPress={update}
    >
      {t("articles.editor.update")}
    </Button>
  );
};
