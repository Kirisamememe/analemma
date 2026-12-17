import { type ReactNode, useState } from "react";

import { checkListedFields } from "@analemma/contract";

import { ArticlePreview } from "./article-preview";
import type { PreviewAccess } from "./logic/preview-access";
import { PreviewProblems } from "./preview-problems";
import { PublishArticleButton } from "./publish-article-button";

import {
  FieldsScope,
  type ServerErrorStore,
  type UncommittedInputStore,
} from "@/components/forms";
import { ArticleUpdateButton } from "@/features/articles/editor/article-update-button";
import { useValueStore } from "@/features/articles/editor/hooks/use-value-store";
import type { ArticleContent } from "@/features/articles/logic/article-content";
import { toUpdateProblems } from "@/features/articles/logic/update-problems";
import type { ArticleDetail } from "@/features/articles/queries/article-query";
import type { ArticleSession } from "@/features/articles/saving/create-article-session";
import { ArticleEditorLayout } from "@/features/articles/ui/editor/article-editor-layout";
import type { ValueStore } from "@/features/articles/value-store";
import { useTranslate } from "@/i18n/use-translate";
import type { AttachedTag } from "@/queries/tags-query";

/** プレビューの画面に渡す値。 */
type Props = {
  /** 開いた記事。 */
  article: Pick<ArticleDetail, "id" | "status">;
  /** プレビューの開閉と、本文の描き方。 */
  preview: PreviewAccess;
  /** 記事の公開状態。 */
  status: ReactNode;
  /** 今編集している内容を読む関数。 */
  read: () => ArticleContent;
  /** 記事に付いているタグの入れ物。 */
  tags: ValueStore<AttachedTag[]>;
  /** 書きかけを持つ、編集の作業。 */
  session: ArticleSession;
  /** 記事情報の欄に出す誤り。 */
  problems: ServerErrorStore;
  /** 記事情報の日時の入力の途中かどうか。 */
  uncommittedInputs: UncommittedInputStore;
  /** 記事情報の欄を開く関数。 */
  onFix: () => void;
};

/** 開いたときの書きかけを、編集の画面と同じ枠の中で読む形で出し、公開か更新をする画面。 */
export const ArticlePreviewScreen = ({
  article,
  preview,
  status,
  read,
  tags,
  session,
  problems,
  uncommittedInputs,
  onFix,
}: Props): ReactNode => {
  const t = useTranslate();
  const [content] = useState(read); // 出している間は編集できない
  const attached = useValueStore(tags);
  const check = checkListedFields(content);

  const missing =
    check._tag === "Incomplete" ? toUpdateProblems(check) : undefined;

  const isBlocked = missing !== undefined;

  const actions =
    article.status === "published" ? (
      <ArticleUpdateButton
        isBlocked={isBlocked}
        problems={problems}
        session={session}
        uncommittedInputs={uncommittedInputs}
      />
    ) : (
      <PublishArticleButton
        id={article.id}
        isBlocked={isBlocked}
        problems={problems}
        session={session}
        status={article.status}
        title={content.title ?? t("articles.untitled")}
        onPublished={preview.onPublished}
      />
    );

  return (
    <ArticleEditorLayout actions={actions} back={preview.back} status={status}>
      <ArticlePreview
        content={content}
        format={preview.format}
        notice={
          <FieldsScope
            serverErrors={problems}
            uncommittedInputs={uncommittedInputs}
          >
            <PreviewProblems
              missing={missing}
              onFix={() => {
                onFix();
                preview.close();
              }}
            />
          </FieldsScope>
        }
        tags={attached}
      />
    </ArticleEditorLayout>
  );
};
