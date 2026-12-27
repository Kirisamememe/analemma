import type { ReactNode } from "react";

import { Overlay } from "@analemma/ui/layout";
import { Separator } from "@analemma/ui/primitives/separator";

/** 領域の縁を、重ねた Separator で描いた例。 */
export const SeparatorEdge = (): ReactNode => (
  <Overlay placement="bottom">
    <Separator />
  </Overlay>
);
