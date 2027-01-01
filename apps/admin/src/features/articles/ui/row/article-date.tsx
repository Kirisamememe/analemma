import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";
import { Text } from "@analemma/ui/typography";

import {
  formatDayNumber,
  formatMonth,
  formatMonthDay,
} from "@/i18n/format-date-time";
import { useLocale } from "@/i18n/use-translate";

type Props = {
  /** 出す日時(ISO 8601)。 */
  datetime: string;
};

/** 行の先頭に、小さい月と大きい日を縦に並べて出す日付。 */
export const ArticleDate = ({ datetime }: Props): ReactNode => {
  const locale = useLocale();

  return (
    <time className="block w-8 shrink-0" dateTime={datetime}>
      <VStack as="span" gap={0}>
        <Text aria-hidden as="span" numeric tone="muted" variant="caption">
          {formatMonth(locale, datetime)}
        </Text>
        <Text aria-hidden as="span" numeric tone="muted" variant="section">
          {formatDayNumber(locale, datetime)}
        </Text>
      </VStack>
      <VisuallyHidden>{formatMonthDay(locale, datetime)}</VisuallyHidden>
    </time>
  );
};
