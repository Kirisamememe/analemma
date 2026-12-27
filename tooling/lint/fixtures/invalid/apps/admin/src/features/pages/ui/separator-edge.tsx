import type { ReactNode } from "react";

import { Overlay } from "@analemma/ui/layout";
import { Separator } from "@analemma/ui/primitives/separator";

type Props = {
  /** 線を出すか。 */
  shown: boolean;
};

/** 領域の縁を、重ねた Separator で描いた例。 */
export const SeparatorEdge = ({ shown }: Props): ReactNode => (
  <>
    <Overlay placement="bottom">
      <Separator />
    </Overlay>
    <Overlay placement="bottom">{shown && <Separator />}</Overlay>
    <Overlay placement="bottom">
      {shown ? (
        <>
          <Separator />
          <span />
        </>
      ) : null}
    </Overlay>
  </>
);
