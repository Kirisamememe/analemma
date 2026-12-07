import type { ReactNode } from "react";

import { Icon } from "@analemma/ui/primitives/graphics";
import { Text } from "@analemma/ui/typography";

import { initialOf } from "./logic/article-initial";

type Props = {
  /** 記事のタイトル。 */
  title: string;
};

/** カバーの無い記事を、タイトルの頭の1文字で見分ける。 */
export const ArticleInitial = ({ title }: Props): ReactNode => {
  const initial = initialOf(title);

  return (
    <span
      aria-hidden
      className="grid size-full place-items-center text-fg/30 select-none"
    >
      {initial === undefined ? (
        <Icon name="file-text" size="lg" />
      ) : (
        <Text as="span" variant="page-header">
          {initial}
        </Text>
      )}
    </span>
  );
};
