import type { ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

import { ArticleCover } from "@/components/articles/ui/article-cover";
import { formatShortDateTime } from "@/i18n/format-date-time";
import { useLocale, useTranslate } from "@/i18n/use-translate";
import type { ArticleSummary } from "@/queries/articles-query";

const SHOWN = 3; // 並べる記事の数

type Props = {
  /** 新しい順の公開中の記事。 */
  articles: readonly ArticleSummary[];
  /** 日時を短く書くための、今の日時。 */
  now: Date;
};

/** 公開サイトに渡す記事のうち、新しい数件と、残りの件数。 */
export const CollectionArticles = ({ articles, now }: Props): ReactNode => {
  const t = useTranslate();
  const locale = useLocale();
  const rest = articles.length - SHOWN;

  if (articles.length === 0) {
    return (
      <Text className="px-3 py-4" tone="muted" variant="caption">
        {t("pageModuleEditor.collection.empty")}
      </Text>
    );
  }

  return (
    <VStack className="py-1" gap={0}>
      <VStack as="ul" gap={0}>
        {articles.slice(0, SHOWN).map(({ id, title, cover, datetime }) => (
          <li key={id}>
            <HStack className="h-12.5 px-3" gap={3} wrap={false}>
              <ArticleCover
                className="h-10.5 w-14"
                cover={cover}
                title={title}
              />
              <Text as="span" className="grow" truncate>
                {title}
              </Text>
              <time className="shrink-0" dateTime={datetime}>
                <Text as="span" numeric tone="muted" variant="caption">
                  {formatShortDateTime(locale, { iso: datetime, now })}
                </Text>
              </time>
            </HStack>
          </li>
        ))}
      </VStack>
      {rest > 0 && (
        <HStack className="px-3 pb-1.5" gap={3} wrap={false}>
          <span className="w-14 shrink-0" />
          <Text tone="muted" variant="caption">
            {t("pageModuleEditor.collection.rest", { count: rest })}
          </Text>
        </HStack>
      )}
    </VStack>
  );
};
