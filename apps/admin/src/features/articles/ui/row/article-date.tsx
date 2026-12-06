import type { ReactNode } from "react";

import { Stack } from "@analemma/ui/layout";
import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";
import { typography } from "@analemma/ui/typography";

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

/** 行の頭に、月を小さく、日を大きく積んで出す日付。 */
export const ArticleDate = ({ datetime }: Props): ReactNode => {
  const locale = useLocale();

  return (
    <time className="block w-8 shrink-0" dateTime={datetime}>
      <Stack as="span" gap={0}>
        <span
          aria-hidden="true"
          className={typography({
            role: "caption",
            numeric: true,
            className: "text-fg-muted",
          })}
        >
          {formatMonth(locale, datetime)}
        </span>
        <span
          aria-hidden="true"
          className={typography({
            role: "section",
            numeric: true,
            className: "text-fg-muted",
          })}
        >
          {formatDayNumber(locale, datetime)}
        </span>
      </Stack>
      <VisuallyHidden>{formatMonthDay(locale, datetime)}</VisuallyHidden>
    </time>
  );
};
