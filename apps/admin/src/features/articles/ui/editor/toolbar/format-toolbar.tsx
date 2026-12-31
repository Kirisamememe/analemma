import { Fragment, type ReactNode } from "react";

import { Center, HStack } from "@analemma/ui/layout";
import { Separator } from "@analemma/ui/primitives/separator";

/** 区切って並べる、ボタンのまとまり。 */
export type FormatToolGroup = {
  /** まとまりを見分ける値。 */
  readonly key: string;
  /** まとまりのボタン。 */
  readonly tools: ReactNode;
};

/** 書式のツールバーに渡す値。 */
type Props = {
  /** 並べるまとまり。 */
  groups: readonly FormatToolGroup[];
};

/** 書式のボタンを、まとまりごとに縦の線で区切り、ツールバーの幅いっぱいに1行で並べる。 */
export const FormatToolbar = ({ groups }: Props): ReactNode => (
  <HStack className="w-max min-w-full" gap={0} justify="between" wrap={false}>
    {groups.map(({ key, tools }, index) => (
      <Fragment key={key}>
        {index > 0 && (
          <Center className="w-5">
            <Separator className="h-4" orientation="vertical" />
          </Center>
        )}
        {tools}
      </Fragment>
    ))}
  </HStack>
);
