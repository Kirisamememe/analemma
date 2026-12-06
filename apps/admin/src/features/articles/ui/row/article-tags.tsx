import type { ReactNode } from "react";

import { Stack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Icon } from "@analemma/ui/primitives/graphics";
import { typography } from "@analemma/ui/typography";

import type { ArticleTag } from "../logic/pinned-tags";
import { PinnedTag } from "../pinned-tag";

import { useTranslate } from "@/i18n/use-translate";

type Props = {
  /** 付けた固定タグ。 */
  pinnedTags: readonly ArticleTag[];
  /** 付けた普通のタグ。 */
  tags: readonly ArticleTag[];
  /** 公開しているか(固定タグが無いことを、強く知らせる)。 */
  published: boolean;
};

/** 記事に付けた、固定タグと普通のタグ。 */
export const ArticleTags = ({
  pinnedTags,
  tags,
  published,
}: Props): ReactNode => {
  const t = useTranslate();
  const tagText = tags.map(({ name }) => name).join(t("articles.tagSeparator"));

  return (
    <Stack
      align="start"
      className={[
        "min-w-0",
        "@max-2xl/articles:flex-row @max-2xl/articles:items-center @max-2xl/articles:gap-2",
      ]}
      gap={1}
    >
      <div
        className={merge(
          "flex max-w-full min-w-0 shrink-0 gap-1",
          "@2xl/articles:flex-wrap",
        )}
      >
        {pinnedTags.map((tag) => (
          <PinnedTag key={tag.id} name={tag.name} />
        ))}
        {pinnedTags.length === 0 && (
          <span
            className={typography({
              role: "caption",
              className: merge(
                "inline-flex items-center gap-1 text-fg-muted",
                published && "text-warning",
              ),
            })}
          >
            <Icon name="circle-alert" size="xs" />
            {t("articles.noPinnedTag")}
          </span>
        )}
      </div>
      {tagText !== "" && (
        <span
          className={typography({
            role: "caption",
            className: "max-w-full min-w-0 truncate text-fg-muted",
          })}
        >
          {tagText}
        </span>
      )}
    </Stack>
  );
};
