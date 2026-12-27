import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";

/** `ComparisonCell` に渡す値。 */
type Props = {
  /** 見本の部品。 */
  children: ReactNode;
};

/** 見比べる表の、見本を1つ置くセル。 */
export const ComparisonCell = ({ children }: Props): ReactNode => (
  <td>
    <HStack>{children}</HStack>
  </td>
);
