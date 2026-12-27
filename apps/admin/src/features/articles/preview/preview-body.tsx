import type { ReactNode } from "react";

import { imageIds } from "@analemma/directives";

import { useBodyImages } from "./hooks/use-body-images";

import { ErrorState } from "@/components/states/ui/error-state";
import { useBodyImageStates } from "@/features/articles/body-images/hooks/use-body-image-states";
import { ArticlePreviewBody } from "@/features/articles/ui/preview/article-preview-body";
import { useTranslate } from "@/i18n/use-translate";

/** プレビューの本文に渡す値。 */
type Props = {
  /** 本文の文字列。 */
  source: string;
};

/** 本文の画像を読み、公開サイトと同じ変換で本文を描く。 */
export const PreviewBody = ({ source }: Props): ReactNode => {
  const t = useTranslate();
  const states = useBodyImageStates();
  const { query, images } = useBodyImages(imageIds(source), { states });

  return (
    <>
      {query._tag === "Failed" && (
        <ErrorState
          isRetrying={query.isRetrying}
          layout="inline"
          level={2}
          title={t("articles.preview.imagesFailed")}
          onRetry={query.retry}
        />
      )}
      <ArticlePreviewBody
        footnotes={{
          heading: t("articles.preview.footnotes"),
          back: (footnote) =>
            t("articles.preview.footnoteBack", { footnote: String(footnote) }),
        }}
        images={images}
        missing={states.missing}
        source={source}
      />
    </>
  );
};
