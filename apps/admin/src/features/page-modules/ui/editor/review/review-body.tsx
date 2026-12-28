import type { ReactNode, RefCallback } from "react";

import { VStack } from "@analemma/ui/layout";
import { ModalSection } from "@analemma/ui/primitives/overlays";
import { Text } from "@analemma/ui/typography";

/** 確認の本文に渡す値。 */
type Props = {
  /** 変更の前に出す注意。 */
  note: string | undefined;
  /** 本文の要素を受け取る ref callback。 */
  attach: RefCallback<HTMLElement>;
  /** 変更ごとの違い。 */
  children: ReactNode;
};

/** 注意の下に、変更ごとの違いを並べる確認の本文。 */
export const ReviewBody = ({ note, attach, children }: Props): ReactNode => (
  <ModalSection ref={attach}>
    <VStack gap={6}>
      {note !== undefined && <Text tone="muted">{note}</Text>}
      {children}
    </VStack>
  </ModalSection>
);
