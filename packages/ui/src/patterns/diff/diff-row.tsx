import type { ReactNode } from "react";

import { Center, HStack } from "@analemma/ui/layout";
import type { ClassName } from "@analemma/ui/merge";
import { Icon } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";
import { Text } from "@analemma/ui/typography";

const diffRow = tv({
  slots: { row: "", sign: "size-8 shrink-0" },
  variants: {
    kind: {
      removed: { row: "diff-removed", sign: "diff-removed-sign" },
      added: { row: "diff-added", sign: "diff-added-sign" },
      none: {},
    },
  },
});

const ICONS = { removed: "minus", added: "plus", none: undefined } as const;

/** 前後の違いの1行に渡す値。 */
type Props = {
  /** 消した行か、足した行か、どちらでもない行か。 */
  kind: "removed" | "added" | "none";
  /** 行の中身。 */
  children: ReactNode;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** 左に「−」か「+」を置き、消した行と足した行を面の色で分ける行。 */
export const DiffRow = ({ kind, children, className }: Props): ReactNode => {
  const { row, sign } = diffRow({ kind });
  const icon = ICONS[kind];

  return (
    <HStack align="start" className={row({ className })} gap={0} wrap={false}>
      <Center className={sign()}>
        {icon !== undefined && <Icon name={icon} size="sm" weight="bold" />}
      </Center>
      <Text
        as="div"
        className="grow py-1 pe-3 whitespace-pre-wrap"
        variant="body-long"
      >
        {children}
      </Text>
    </HStack>
  );
};
