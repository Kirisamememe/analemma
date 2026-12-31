import type { ReactNode } from "react";

import { Center, VStack } from "@analemma/ui/layout";
import { Icon } from "@analemma/ui/primitives/graphics";

import { nestGeometry } from "./nest-geometry";
import { NestLine } from "./nest-line";

/** まとまりの見出しの左に置く `GroupMarker` に渡す値。 */
type Props = {
  /** フィールドの型。 */
  kind: "group" | "repeat";
  /** 親の group から見出しに枝をつなぐか。 */
  inGroup: boolean;
  /** まとまりにエラーがあるか。 */
  invalid: boolean;
};

/** group と repeat の見出しの左に置く、型のアイコンの丸と、上下へ伸びる線。 */
export const GroupMarker = ({ kind, inGroup, invalid }: Props): ReactNode => (
  <VStack align="center" aria-hidden className="shrink-0" gap={0}>
    {inGroup ? <NestLine shape="lead" /> : <span className="grow" />}
    <div className="relative">
      {inGroup && <NestLine shape="elbowToHeading" />}
      <Center
        as="span"
        className={nestGeometry.markerSize({
          className: [
            "shrink-0 rounded-full",
            "border-2 bg-canvas text-fg-muted",
            invalid && "border-danger text-danger",
          ],
        })}
      >
        <Icon
          name={kind === "group" ? "layers" : "list"}
          size="md"
          weight="bold"
        />
      </Center>
    </div>
    <span className="grow border-s-2 bg-canvas" />
  </VStack>
);
