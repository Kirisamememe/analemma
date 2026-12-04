import { type ReactNode, useId } from "react";

import { tv } from "@analemma/ui/tv";

import { ListHeading } from "./list-heading";

import { formatYear } from "@/i18n/format-date-time";
import { useLocale, useTranslate } from "@/i18n/use-translate";

const yearSection = tv({
  slots: { root: "flex flex-col gap-1", rows: "flex flex-col" },
});

const { root, rows } = yearSection();

type Props = {
  /** まとめた記事の年(公開したことのない記事のまとまりは null)。 */
  year: number | null;
  /** その年の記事の件数。 */
  count: number;
  /** その年の記事の行。 */
  children: ReactNode;
};

/** 同じ年の記事を、年の見出しの下に並べる。 */
export const YearSection = ({ year, count, children }: Props): ReactNode => {
  const t = useTranslate();
  const locale = useLocale();
  const id = useId();

  return (
    <section aria-labelledby={id} className={root()}>
      <ListHeading
        count={t("articles.count", { count })}
        id={id}
        year={year !== null}
        title={
          year === null
            ? t("articles.neverPublished")
            : formatYear(locale, year)
        }
      />
      <ul className={rows()}>{children}</ul>
    </section>
  );
};
