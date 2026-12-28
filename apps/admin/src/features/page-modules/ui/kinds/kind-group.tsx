import { type ReactNode, useId } from "react";

import { VStack } from "@analemma/ui/layout";
import { Heading } from "@analemma/ui/typography";

/** 種類のまとまりに渡す値。 */
type Props = {
  /** まとまりの見出し。 */
  title: string;
  /** 種類のカードか、種類が無いことを伝える欄。 */
  children: ReactNode;
};

/** プリセットかカスタムの見出しの下に、種類を並べるまとまり。 */
export const KindGroup = ({ title, children }: Props): ReactNode => {
  const id = useId();

  return (
    <VStack aria-labelledby={id} as="section" gap={3}>
      <Heading id={id} level={2}>
        {title}
      </Heading>
      {children}
    </VStack>
  );
};
