import type { ReactNode } from "react";

import { PreviewBody } from "./preview-body";
import { PreviewCover } from "./preview-cover";

import type { ArticleContent } from "@/features/articles/logic/article-content";
import { ArticlePreviewDetails } from "@/features/articles/ui/preview/article-preview-details";
import { ArticlePreviewLayout } from "@/features/articles/ui/preview/article-preview-layout";
import { ArticlePreviewMeta } from "@/features/articles/ui/preview/article-preview-meta";
import { useTranslate } from "@/i18n/use-translate";
import type { AttachedTag } from "@/queries/tags-query";

/** プレビューの中身に渡す値。 */
type Props = {
  /** 今編集している内容(送っていない書きかけを含む)。 */
  content: ArticleContent;
  /** 記事に付いているタグ。 */
  tags: readonly AttachedTag[];
  /** 先頭に出す知らせ。 */
  notice?: ReactNode;
};

/** 今編集している記事を、読者が読むときの体裁で出すプレビューの中身。 */
export const ArticlePreview = ({
  content: { slug, summary, datetime, coverImageId, body },
  tags,
  notice,
}: Props): ReactNode => {
  const t = useTranslate();

  return (
    <ArticlePreviewLayout
      cover={coverImageId !== null && <PreviewCover id={coverImageId} />}
      details={<ArticlePreviewDetails slug={slug} summary={summary} />}
      label={t("articles.preview.label")}
      notice={notice}
      meta={<ArticlePreviewMeta datetime={datetime} tags={tags} />}
    >
      <PreviewBody source={body} />
    </ArticlePreviewLayout>
  );
};
