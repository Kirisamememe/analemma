import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

import { formatLongDateTime } from "@/i18n/format-date-time";
import { useLocale, useTranslate } from "@/i18n/use-translate";
import type { AttachedTag } from "@/queries/tags-query";

/** 日時とタグの行に渡す値。 */
type Props = {
  /** 記事の日時(ISO 8601、無ければ null)。 */
  datetime: string | null;
  /** 記事に付いているタグ。 */
  tags: readonly AttachedTag[];
};

/** 記事の日時と、付いているタグの行。 */
export const ArticlePreviewMeta = ({ datetime, tags }: Props): ReactNode => {
  const t = useTranslate();
  const locale = useLocale();

  return (
    <HStack gap={2}>
      <Text
        as="span"
        numeric={datetime !== null}
        tone="muted"
        variant="caption"
      >
        {datetime === null ? (
          t("articles.preview.noDatetime")
        ) : (
          <time dateTime={datetime}>
            {formatLongDateTime(locale, datetime)}
          </time>
        )}
      </Text>
      {tags.map(({ id, name }) => (
        <Text
          as="span"
          className="max-w-full rounded-full bg-surface-muted px-2"
          key={id}
          truncate
          variant="caption"
        >
          {name}
        </Text>
      ))}
    </HStack>
  );
};
