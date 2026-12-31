import type { ReactNode } from "react";

import { VStack } from "@analemma/ui/layout";
import type { IconName } from "@analemma/ui/primitives/graphics";
import { Heading, Text } from "@analemma/ui/typography";

import { StatePanel } from "@/components/states/ui/state-panel";

/** `EmptyState` に渡す値。 */
type Props = {
  /** 欄の中身を表すアイコン。 */
  icon: IconName;
  /** 中身が無いことを伝える見出し。 */
  title: string;
  /** 次にできることの補足。 */
  description?: string | undefined;
  /** 中身を作る操作(ボタンなど)。 */
  actions?: ReactNode;
};

/** 一覧などの中身がまだ無いことを、破線の枠の真ん中で伝える欄。 */
export const EmptyState = ({
  icon,
  title,
  description,
  actions,
}: Props): ReactNode => (
  <StatePanel actions={actions} icon={icon} layout="dashed" tone="neutral">
    <VStack align="center" gap={1}>
      <Heading level={2}>{title}</Heading>
      {description && <Text tone="muted">{description}</Text>}
    </VStack>
  </StatePanel>
);
