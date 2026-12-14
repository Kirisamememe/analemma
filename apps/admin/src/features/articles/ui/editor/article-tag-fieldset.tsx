import { type ReactNode, useId } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import {
  Fieldset,
  Legend,
  NecessityBadge,
} from "@analemma/ui/primitives/form-fields";
import { Text } from "@analemma/ui/typography";

/** 記事のタグの欄の枠に渡す値。 */
type Props = {
  /** 欄の名前。 */
  label: string;
  /** 「任意」のラベルの文言。 */
  optionalLabel: string;
  /** 欄の下に添える説明。 */
  hint: string;
  /** タグを付け外しする操作。 */
  children: ReactNode;
};

/** 記事情報の入力欄と同じ形の見出しと説明で、タグを付け外しする操作を囲む。 */
export const ArticleTagFieldset = ({
  label,
  optionalLabel,
  hint,
  children,
}: Props): ReactNode => {
  const hintId = useId();

  return (
    <Fieldset aria-describedby={hintId}>
      <Legend className="pb-1.5">
        <HStack as="span" gap={2}>
          {label}
          <NecessityBadge necessity="optional">{optionalLabel}</NecessityBadge>
        </HStack>
      </Legend>
      <VStack gap={1.5}>
        {children}
        <Text id={hintId} tone="muted" variant="caption">
          {hint}
        </Text>
      </VStack>
    </Fieldset>
  );
};
