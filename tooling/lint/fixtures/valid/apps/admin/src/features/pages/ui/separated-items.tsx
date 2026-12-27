import type { ReactNode } from "react";

import { HStack, Overlay } from "@analemma/ui/layout";
import { Separator } from "@analemma/ui/primitives/separator";

/** 重ねた段の中で、並べた2つの間に Separator を置いた例。 */
export const SeparatedItems = (): ReactNode => (
  <Overlay placement="bottom">
    <HStack className="rounded-control border bg-surface">
      <span />
      <Separator orientation="vertical" />
      <span />
    </HStack>
  </Overlay>
);
