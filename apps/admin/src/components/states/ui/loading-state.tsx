import type { ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { LoadingStatus } from "@analemma/ui/patterns";
import { Skeleton } from "@analemma/ui/primitives/graphics";

const ROWS = [0, 1, 2] as const;

/** 読み込み中の欄に渡す値。 */
type Props = {
  /** 読み込んでいることを伝える文言。 */
  label: string;
} & (
  | {
      /** 読み込む中身の形(一覧・フォーム)。 */
      layout: "list" | "form";
    }
  | {
      /** 画面の形に合わせた skeleton。 */
      layout: "custom";
      /** 読み込み中に表示する skeleton。 */
      children: ReactNode;
    }
);

/** 中身の形に合わせた skeleton で、読み込んでいることを伝える欄。 */
export const LoadingState = (props: Props): ReactNode => {
  if (props.layout === "custom") {
    return (
      <VStack className="loading-state-animation" gap={4}>
        <LoadingStatus label={props.label} />
        {props.children}
      </VStack>
    );
  }

  return (
    <VStack className="loading-state-animation" gap={4}>
      <LoadingStatus label={props.label} />
      {ROWS.map((index) =>
        props.layout === "list" ? (
          <HStack as="span" gap={4} justify="between" key={index} wrap={false}>
            <VStack as="span" className="grow" gap={1}>
              <Skeleton shape="text" width="md" />
              <Skeleton shape="caption" width="lg" />
            </VStack>
            <Skeleton shape="control-sm" width="xs" />
          </HStack>
        ) : (
          <VStack as="span" gap={1.5} key={index}>
            <Skeleton shape="text" width="sm" />
            <Skeleton shape="control" width="full" />
          </VStack>
        ),
      )}
    </VStack>
  );
};
