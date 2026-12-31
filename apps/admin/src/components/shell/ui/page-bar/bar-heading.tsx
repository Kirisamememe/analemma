import { type ReactNode, use } from "react";
import { createPortal } from "react-dom";

import { VStack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { Heading, Text } from "@analemma/ui/typography";

import { useBarPassing } from "./hooks/use-bar-passing";
import { PageBarContext } from "./page-bar-context";

/** 上部のバーのある画面の見出しに渡す値。 */
type Props = {
  /** 画面の名前。 */
  title: string;
  /** 画面の補足。 */
  description?: string | undefined;
};

/** 画面の名前と補足を出し、同じ名前を上部のバーの戻るリンクにも渡す見出し。 */
export const BarHeading = ({ title, description }: Props): ReactNode => {
  const { titleSlot, isHeadingPast } = use(PageBarContext);

  const barTitle = (
    <Text
      as="span"
      className={merge(
        "text-fg transition",
        !isHeadingPast && "translate-y-1 opacity-0",
      )}
      truncate
      variant="label"
    >
      {title}
    </Text>
  );

  return (
    <VStack gap={2} ref={useBarPassing()}>
      <Heading level={1} variant="page-header">
        {title}
      </Heading>
      {description !== undefined && <Text tone="muted">{description}</Text>}
      {titleSlot !== null && createPortal(barTitle, titleSlot)}
    </VStack>
  );
};
