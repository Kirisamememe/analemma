import type { ReactNode } from "react";

import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

import {
  formatDayNumber,
  formatMonth,
  formatMonthDay,
} from "@/i18n/format-date-time";
import { useLocale } from "@/i18n/use-translate";

const articleDate = tv({
  slots: {
    root: "flex w-8 shrink-0 flex-col",
    month: "text-fg-muted",
    day: "text-fg-muted",
  },
});

const { root, month, day } = articleDate();

type Props = {
  /** 出す日時(ISO 8601)。 */
  datetime: string;
};

/** 行の頭に、月を小さく、日を大きく積んで出す日付。 */
export const ArticleDate = ({ datetime }: Props): ReactNode => {
  const locale = useLocale();

  return (
    <time className={root()} dateTime={datetime}>
      <span
        aria-hidden="true"
        className={typography({
          role: "caption",
          numeric: true,
          className: month(),
        })}
      >
        {formatMonth(locale, datetime)}
      </span>
      <span
        aria-hidden="true"
        className={typography({
          role: "section",
          numeric: true,
          className: day(),
        })}
      >
        {formatDayNumber(locale, datetime)}
      </span>
      <VisuallyHidden>{formatMonthDay(locale, datetime)}</VisuallyHidden>
    </time>
  );
};
