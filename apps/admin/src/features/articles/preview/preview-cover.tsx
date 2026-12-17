import type { ReactNode } from "react";

import { useImage } from "@/components/images/hooks/use-image";
import { ErrorState } from "@/components/states/ui/error-state";
import { ArticlePreviewCover } from "@/features/articles/ui/preview/article-preview-cover";
import { ArticlePreviewCoverLoading } from "@/features/articles/ui/preview/article-preview-cover-loading";
import { useTranslate } from "@/i18n/use-translate";

/** プレビューのカバーに渡す値。 */
type Props = {
  /** カバーの画像の ID。 */
  id: string;
};

/** カバーの画像を読んで出し、もう無い画像なら枠ごと出さない。 */
export const PreviewCover = ({ id }: Props): ReactNode => {
  const t = useTranslate();
  const query = useImage(id);

  if (query._tag === "Loading") {
    return <ArticlePreviewCoverLoading />;
  }

  if (query._tag === "Failed") {
    return (
      <ErrorState
        isRetrying={query.isRetrying}
        layout="inline"
        level={2}
        title={t("articles.preview.coverFailed")}
        onRetry={query.retry}
      />
    );
  }

  if (query.data._tag !== "Succeeded") return null;

  const { alt, deliveryImages } = query.data.data;
  const largest = deliveryImages.at(-1);

  return (
    largest !== undefined && (
      <ArticlePreviewCover
        alt={alt ?? ""}
        candidates={deliveryImages}
        image={largest}
      />
    )
  );
};
