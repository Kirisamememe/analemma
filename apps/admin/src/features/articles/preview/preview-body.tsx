import type { ReactNode } from "react";

import { useBodyImages } from "./hooks/use-body-images";
import type { ArticleBodyFormat } from "./logic/article-body";

import { ErrorState } from "@/components/states/ui/error-state";
import { useBodyImageStates } from "@/features/articles/body-images/hooks/use-body-image-states";
import { useTranslate } from "@/i18n/use-translate";

/** プレビューの本文に渡す値。 */
type Props = {
  /** 本文の文字列。 */
  source: string;
  /** 本文の形式を知る側の関数。 */
  format: ArticleBodyFormat;
};

/** 本文の画像を読み、公開サイトと同じ変換で本文を描く。 */
export const PreviewBody = ({ source, format }: Props): ReactNode => {
  const t = useTranslate();
  const states = useBodyImageStates();

  const { query, images } = useBodyImages(format.imageIds(source), {
    states,
  });

  const body = format.render({
    source,
    images,
    missing: states.missing,
    footnotes: {
      heading: t("articles.preview.footnotes"),
      back: (footnote) =>
        t("articles.preview.footnoteBack", { footnote: String(footnote) }),
    },
  });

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
      {body}
    </>
  );
};
