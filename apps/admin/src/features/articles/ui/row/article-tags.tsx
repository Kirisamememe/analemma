import type { ReactNode } from "react";

import { Cluster, VStack } from "@analemma/ui/layout";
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
    <VStack
      align="start"
      className={merge(
        "@max-2xl/articles:flex-row @max-2xl/articles:items-center @max-2xl/articles:gap-2",
        className,
      )}
      gap={1}
    >
      <Cluster
        align="stretch"
        className={["max-w-full shrink-0", "@2xl/articles:flex-wrap"]}
        gap={1}
        wrap={false}
      >
        {pinnedTags.map((tag) => (
          <PinnedTag key={tag.id} name={tag.name} />
        ))}
        {pinnedTags.length === 0 && (
          <Cluster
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
          </Cluster>
        )}
      </Cluster>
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
    </VStack>
  );
};
