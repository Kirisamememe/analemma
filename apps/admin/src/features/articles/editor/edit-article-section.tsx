import type { ReactNode } from "react";

import { Notice } from "@analemma/ui/primitives/notice";

import { ArticleEditor } from "./article-editor";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { ErrorState } from "@/components/states/ui/error-state";
import type { OpenBodyEditor } from "@/features/articles/editor/logic/body-editor";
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
};

/** 記事を読み、読めたら編集の画面を、読めるまでは同じ骨組みに読み込み中か失敗を出す。 */
export const EditArticleSection = ({
  id,
  back,
  openEditor,
}: Props): ReactNode => {
  const { api } = useAppContext();
  const t = useTranslate();

  const query = useApiQuery({
    key: articleQueryKey(id),
    load: () => loadArticle(api, id),
    onRefreshError: "keep", // 下書きでなくなって取り直すのに失敗しても、書いている途中のエディタを閉じない
  });

  if (query._tag === "Loaded" && query.data._tag === "Succeeded") {
    return (
      <ArticleEditor
        key={query.data.data.id} // 編集の作業とエディタは開いたときの記事から作るため、記事ごとに作り直す
        article={query.data.data}
        back={back}
        openEditor={openEditor}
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

    if (query._tag === "Loaded") {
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
