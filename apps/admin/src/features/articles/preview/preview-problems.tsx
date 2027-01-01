import type { ReactNode } from "react";

import { useServerError } from "@/components/forms";
import type { UpdateProblems } from "@/features/articles/logic/update-problems";
import { ArticlePreviewProblems } from "@/features/articles/ui/preview/article-preview-problems";
import { useTranslate } from "@/i18n/use-translate";

/** プレビューに出す、記事情報のエラーメッセージに渡す値。 */
type Props = {
  /** 出している内容の、足りないか書式に合わない所。 */
  missing: UpdateProblems | undefined;
  /** 記事情報の欄を開いて、編集の画面に戻る関数。 */
  onFix: () => void;
};

/** 出している内容に足りないものと、公開か更新が止まった理由の知らせ。 */
export const PreviewProblems = ({ missing, onFix }: Props): ReactNode => {
  const t = useTranslate();

  const refused = [
    useServerError("title"),
    useServerError("slug"),
    useServerError("datetime"),
  ];

  const messages =
    missing === undefined
      ? refused.filter((message) => message !== undefined)
      : Object.values(missing).map((key) => t(key));

  return (
    messages.length > 0 && (
      <ArticlePreviewProblems
        fixLabel={t("articles.preview.fix")}
        messages={messages}
        title={t("articles.preview.problems")}
        onFix={onFix}
      />
    )
  );
};
