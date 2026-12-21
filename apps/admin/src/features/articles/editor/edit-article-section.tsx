import type { ReactNode } from "react";

import { Notice } from "@analemma/ui/primitives/notice";

import { ArticleEditor } from "./article-editor";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { ErrorState } from "@/components/states/ui/error-state";
import { useArticleBackup } from "@/features/articles/editor/hooks/use-article-backup";
import { useArticleReopening } from "@/features/articles/editor/hooks/use-article-reopening";
import { openArticle } from "@/features/articles/editor/logic/article-opening";
import type { OpenBodyEditor } from "@/features/articles/editor/logic/body-editor";
import type { PreviewAccess } from "@/features/articles/preview/logic/preview-access";
import {
  articleQueryKey,
  loadArticle,
} from "@/features/articles/queries/article-query";
import { ArticleEditorFallback } from "@/features/articles/ui/editor/article-editor-fallback";
import { ArticleEditorLayout } from "@/features/articles/ui/editor/article-editor-layout";
import { ArticleEditorLoading } from "@/features/articles/ui/editor/article-editor-loading";
import { useTranslate } from "@/i18n/use-translate";

/** 記事を読んで編集の画面を出す欄に渡す値。 */
type Props = {
  /** 編集する記事の ID。 */
  id: string;
  /** 一覧へ戻るリンク。 */
  back: ReactNode;
  /** 本文のエディタを開く関数。 */
  openEditor: OpenBodyEditor;
  /** プレビューの開閉と、本文の描き方。 */
  preview: PreviewAccess;
};

/** 記事とブラウザの書きかけを読み、読めたら編集の画面を、読めるまでは同じ骨組みに読み込み中か失敗を出す。 */
export const EditArticleSection = ({
  id,
  back,
  openEditor,
  preview,
}: Props): ReactNode => {
  const { api } = useAppContext();
  const t = useTranslate();

  const query = useApiQuery({
    key: articleQueryKey(id),
    load: () => loadArticle(api, id),
    keepsDataOnRefreshError: true, // 下書きでなくなって取り直すのに失敗しても、書いている途中のエディタを閉じない
  });

  const backup = useArticleBackup(id);
  const reopening = useArticleReopening(id);

  if (
    query._tag === "Loaded" &&
    query.data._tag === "Succeeded" &&
    backup !== undefined
  ) {
    const article = query.data.data;

    return (
      <ArticleEditor
        key={`${article.id}:${String(reopening.count)}`} // 開いた記事から作るため、記事ごと・開き直すごとに作り直す
        article={article}
        back={back}
        opening={openArticle(article, backup)}
        openEditor={openEditor}
        preview={preview}
        onStale={reopening.reopen}
      />
    );
  }

  const content = (): ReactNode => {
    if (query._tag === "Failed") {
      return (
        <ErrorState
          isRetrying={query.isRetrying}
          layout="embedded"
          level={2}
          title={t("articles.editor.loadFailed")}
          onRetry={query.retry}
        />
      );
    }

    if (query._tag === "Loaded" && query.data._tag !== "Succeeded") {
      return <Notice tone="warning">{t("articles.editor.gone")}</Notice>;
    }

    return <ArticleEditorLoading label={t("ui.loading")} />;
  };

  return (
    <ArticleEditorLayout back={back} status={null}>
      <ArticleEditorFallback>{content()}</ArticleEditorFallback>
    </ArticleEditorLayout>
  );
};
