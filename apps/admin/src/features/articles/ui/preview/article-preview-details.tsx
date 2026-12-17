import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";

import { ArticlePreviewDetail } from "./article-preview-detail";

import { useTranslate } from "@/i18n/use-translate";

/** 記事のページに出ない情報の帯に渡す値。 */
type Props = {
  /** slug(無ければ null)。 */
  slug: string | null;
  /** 概要(無ければ null)。 */
  summary: string | null;
};

/** 記事のページには出ない、slug と概要を確かめる帯。 */
export const ArticlePreviewDetails = ({ slug, summary }: Props): ReactNode => {
  const t = useTranslate();

  return (
    <VStack
      as="dl"
      className="rounded-control bg-surface-sunken px-4 py-3"
      gap={1.5}
    >
      <ArticlePreviewDetail
        isCode
        label={t("articles.editor.fields.slug")}
        value={slug}
      />
      <ArticlePreviewDetail
        label={t("articles.editor.fields.summary")}
        value={summary}
      />
    </VStack>
  );
};
