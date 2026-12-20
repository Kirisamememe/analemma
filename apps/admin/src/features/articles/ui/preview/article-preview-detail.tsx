import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

import { useTranslate } from "@/i18n/use-translate";

/** 帯の1行に渡す値。 */
type Props = {
  /** 項目の名前。 */
  label: string;
  /** 項目の値(無ければ null)。 */
  value: string | null;
  /** 値を等幅の字体で出すか。 */
  isCode?: boolean;
};

/** 記事のページに出ない情報の帯の、項目の名前と値の1行。 */
export const ArticlePreviewDetail = ({
  label,
  value,
  isCode = false,
}: Props): ReactNode => {
  const t = useTranslate();
  const fontClassName = value !== null && isCode ? "font-mono" : undefined;
  const tone = value === null ? "muted" : "default";

  return (
    <HStack align="start" gap={4} wrap={false}>
      <dt className="w-16 shrink-0">
        <Text as="span" tone="muted">
          {label}
        </Text>
      </dt>
      <dd>
        <Text as="span" className={fontClassName} tone={tone}>
          {value ?? t("articles.preview.unset")}
        </Text>
      </dd>
    </HStack>
  );
};
