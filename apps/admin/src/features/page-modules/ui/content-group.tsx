import { useId, type ReactNode } from "react";

import { Center, HStack, VStack } from "@analemma/ui/layout";
import { ChangedBadge } from "@analemma/ui/primitives/form-fields";
import { Text } from "@analemma/ui/typography";

import { Branch } from "./branch";
import { ContentFieldset } from "./content-fieldset";
import { GroupMarker } from "./group-marker";
import { nestGeometry } from "./nest-geometry";

/** group と repeat のまとまりに渡す値。 */
export type ContentGroupProps = {
  /** 見出しの名前。 */
  label: string;
  /** まとまりに結び付いたエラー。 */
  error: string | undefined;
  /** 値を変えたことを示す文言。 */
  changedLabel?: string | undefined;
  /** フィールドの型。 */
  kind: "group" | "repeat";
  /** 親の group から見出しに枝をつなぐか。 */
  inGroup?: boolean;
  /** まとまりの中身。 */
  children: ReactNode;
};

/** group と repeat に、見出しの名前とエラーの説明を結び付ける。 */
export const ContentGroup = ({
  label,
  error,
  changedLabel,
  kind,
  inGroup = false,
  children,
}: ContentGroupProps): ReactNode => {
  const titleId = useId();
  const errorId = useId();
  const invalid = error !== undefined;

  const message = invalid && (
    <Branch parent={kind} isFirst>
      <Text id={errorId} role="alert" tone="danger" variant="caption">
        {error}
      </Text>
    </Branch>
  );

  return (
    <ContentFieldset titleId={titleId} errorId={errorId} invalid={invalid}>
      <HStack
        align="stretch"
        className={nestGeometry.columnGap()}
        gap={0}
        wrap={false}
      >
        <GroupMarker kind={kind} inGroup={inGroup} invalid={invalid} />
        <Text
          as="span"
          className="self-center"
          id={titleId}
          tone={invalid ? "danger" : "default"}
          variant="section"
        >
          {label}
        </Text>
        {changedLabel !== undefined && (
          <Center className="shrink-0 ps-2">
            <ChangedBadge>{changedLabel}</ChangedBadge>
          </Center>
        )}
      </HStack>
      <HStack
        align="stretch"
        className={nestGeometry.columnGap()}
        gap={0}
        wrap={false}
      >
        <span aria-hidden="true" className={nestGeometry.indentColumn()} />
        <VStack className="grow" gap={0}>
          {message}
          {children}
        </VStack>
      </HStack>
    </ContentFieldset>
  );
};
