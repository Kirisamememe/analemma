import { type ReactNode, useId } from "react";

import { VStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

/** 情報の欄のまとまりに渡す値。 */
type Props = {
  /** まとまりの見出し。 */
  title: string;
  /** まとまりの中身。 */
  children: ReactNode;
};

/** 情報の欄の中で、見出しの下に1つの箱を置くまとまり。 */
export const PanelSection = ({ title, children }: Props): ReactNode => {
  const id = useId();

  return (
    <VStack aria-labelledby={id} as="section" gap={2}>
      <h2 id={id}>
        <Text as="span" tone="muted">
          {title}
        </Text>
      </h2>
      {children}
    </VStack>
  );
};
