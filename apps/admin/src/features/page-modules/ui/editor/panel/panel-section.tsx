import { type ReactNode, useId } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

/** 情報の欄のまとまりに渡す値。 */
type Props = {
  /** まとまりの見出し。 */
  title: string;
  /** 見出しの右に添える文言。 */
  note?: string | undefined;
  /** まとまりの中身。 */
  children: ReactNode;
};

/** 情報の欄の中で、見出しの下に1つの箱を置くまとまり。 */
export const PanelSection = ({ title, note, children }: Props): ReactNode => {
  const id = useId();

  return (
    <VStack aria-labelledby={id} as="section" gap={2}>
      <HStack justify="between" wrap={false}>
        <h2 id={id}>
          <Text as="span" tone="muted">
            {title}
          </Text>
        </h2>
        {note !== undefined && (
          <Text as="span" className="shrink-0" tone="muted">
            {note}
          </Text>
        )}
      </HStack>
      {children}
    </VStack>
  );
};
