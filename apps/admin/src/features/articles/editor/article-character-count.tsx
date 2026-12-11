import type { ReactNode } from "react";

import { Text } from "@analemma/ui/typography";

import type { ValueStore } from "@/features/articles/editor/create-body-mount";
import { useValueStore } from "@/features/articles/editor/hooks/use-value-store";
import { ArticleEditorStat } from "@/features/articles/ui/editor/article-editor-stat";
import { useLocale, useTranslate } from "@/i18n/use-translate";

/** 本文の文字数を出す部品に渡す値。 */
type Props = {
  /** 本文のエディタが知らせる、本文の長さ。 */
  store: ValueStore<number>;
};

/** 本文の文字数(Markdown のソースの長さ)を出す。 */
export const ArticleCharacterCount = ({ store }: Props): ReactNode => {
  const t = useTranslate();
  const locale = useLocale();
  const length = useValueStore(store);

  return (
    <ArticleEditorStat>
      <Text as="span" numeric tone="muted" variant="caption">
        {t("articles.editor.characters", {
          length: length.toLocaleString(locale),
        })}
      </Text>
    </ArticleEditorStat>
  );
};
