import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { type ClassName, merge } from "@analemma/ui/merge";
import { Icon } from "@analemma/ui/primitives/graphics";
import { Text } from "@analemma/ui/typography";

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
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
};

/** 記事に付けた、固定タグと普通のタグ。 */
export const ArticleTags = ({
  pinnedTags,
  tags,
  published,
  className,
}: Props): ReactNode => {
  const t = useTranslate();
  const tagText = tags.map(({ name }) => name).join(t("articles.tagSeparator"));

  return (
    <HStack
      className={merge("@sm:flex-col @sm:items-start @sm:gap-1", className)}
      gap={2}
      wrap={false}
    >
      <HStack
        align="stretch"
        className={["max-w-full shrink-0", "@sm:flex-wrap"]}
        gap={1}
        wrap={false}
      >
        {pinnedTags.map((tag) => (
          <PinnedTag key={tag.id} name={tag.name} />
        ))}
        {pinnedTags.length === 0 && (
          <HStack
            as="span"
            className={merge("text-fg-muted", published && "text-warning")}
            gap={1}
            inline
            wrap={false}
          >
            <Icon name="circle-alert" size="xs" />
            <Text as="span" variant="caption">
              {t("articles.noPinnedTag")}
            </Text>
          </HStack>
        )}
      </HStack>
      {tagText !== "" && (
        <Text
          as="span"
          className="max-w-full"
          tone="muted"
          truncate
          variant="caption"
        >
          {tagText}
        </Text>
      )}
    </HStack>
  );
};
