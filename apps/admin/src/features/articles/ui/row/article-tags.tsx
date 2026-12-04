import type { ReactNode } from "react";

import { Icon } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

import type { ArticleTag } from "../logic/pinned-tags";
import { PinnedTag } from "../pinned-tag";

import { useTranslate } from "@/i18n/use-translate";

const articleTags = tv({
  slots: {
    root: [
      "flex min-w-0 items-center gap-2",
      "@2xl/articles:flex-col @2xl/articles:items-start @2xl/articles:gap-1",
    ],
    pinned: [
      "flex max-w-full min-w-0 shrink-0 gap-1",
      "@2xl/articles:flex-wrap",
    ],
    missing: "inline-flex items-center gap-1 text-fg-muted",
    tags: "max-w-full min-w-0 truncate text-fg-muted",
  },
  variants: { warn: { true: { missing: "text-warning" } } },
});

const { root, pinned, tags: tagsStyle } = articleTags();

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
  const missing = articleTags({ warn: published }).missing();
  const tagText = tags.map(({ name }) => name).join(t("articles.tagSeparator"));

  return (
    <div className={root()}>
      <div className={pinned()}>
        {pinnedTags.map((tag) => (
          <PinnedTag key={tag.id} name={tag.name} />
        ))}
        {pinnedTags.length === 0 && (
          <span className={typography({ role: "caption", className: missing })}>
            <Icon name="circle-alert" size="xs" />
            {t("articles.noPinnedTag")}
          </span>
        )}
      </div>
      {tagText !== "" && (
        <span
          className={typography({ role: "caption", className: tagsStyle() })}
        >
          {tagText}
        </span>
      )}
    </div>
  );
};
