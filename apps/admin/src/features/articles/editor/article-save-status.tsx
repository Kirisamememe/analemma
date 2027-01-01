import type { ReactNode } from "react";

import { toSaveStatusLine } from "@/features/articles/editor/logic/save-status-line";
import { useValueStore } from "@/features/articles/hooks/use-value-store";
import type { SaveStatus } from "@/features/articles/saving/save-status";
import { ArticleEditorStat } from "@/features/articles/ui/editor/article-editor-stat";
import { SaveStatusView } from "@/features/articles/ui/editor/save-status-view";
import type { ValueStore } from "@/features/articles/value-store";
import { formatDateTime } from "@/i18n/format-date-time";
import { useLocale, useTranslate } from "@/i18n/use-translate";

/** 保存の状態を出す部品に渡す値。 */
type Props = {
  /** `ArticleSession` が持つ、保存の状態。 */
  store: ValueStore<SaveStatus>;
};

/** `ArticleSession` の保存の状態を読み、最後に保存できた日時か失敗を出す。 */
export const ArticleSaveStatus = ({ store }: Props): ReactNode => {
  const t = useTranslate();
  const locale = useLocale();
  const line = toSaveStatusLine(useValueStore(store));

  const view = (): ReactNode => {
    if (line === null) return null;

    if (line.state === "Failed") {
      return (
        <SaveStatusView
          label={t(line.label)}
          state={line.state}
          text={t(line.message)}
        />
      );
    }

    if (line.state === "Saving") {
      return (
        <SaveStatusView
          dateTime={line.savedAt ?? undefined}
          label={t(line.label)}
          state={line.state}
          text={
            line.savedAt === null
              ? undefined
              : formatDateTime(locale, line.savedAt)
          }
        />
      );
    }

    const datetime = formatDateTime(locale, line.savedAt);

    return (
      <SaveStatusView
        dateTime={line.savedAt}
        label={t(line.label, { datetime })}
        state={line.state}
        text={datetime}
      />
    );
  };

  return <ArticleEditorStat as="output">{view()}</ArticleEditorStat>;
};
