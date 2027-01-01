import { useId, type ReactNode } from "react";

import { HStack, VStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

import { ContentFieldset } from "../content-fieldset";
import { nestGeometry } from "../nest-geometry";

/** repeat の要素の枠に渡す値。 */
export type RepeatItemCardProps = {
  /** 要素の見出しの名前。 */
  label: string;
  /** 要素に結び付いたエラー。 */
  error: string | undefined;
  /** 要素のヘッダーに置く操作。 */
  actions: ReactNode;
  /** 要素の中身。 */
  children: ReactNode;
};

/** repeat の1つの要素を、ヘッダーと操作の付いた枠で包む。 */
export const RepeatItemCard = ({
  label,
  error,
  actions,
  children,
}: RepeatItemCardProps): ReactNode => {
  const titleId = useId();
  const errorId = useId();
  const invalid = error !== undefined;
  const labelTone = invalid ? "danger" : "default";

  const message = invalid && (
    <Text id={errorId} role="alert" tone="danger" variant="caption">
      {error}
    </Text>
  );

  return (
    <ContentFieldset titleId={titleId} errorId={errorId} invalid={invalid}>
      <HStack
        align="start"
        className={nestGeometry.itemBar({
          className: ["min-h-10 py-1 pe-1", "rounded-control bg-surface-muted"],
        })}
        gap={0}
      >
        <Text
          className="self-start py-1.5"
          id={titleId}
          tone={labelTone}
          variant="label"
        >
          {label}
        </Text>
        <HStack
          align="stretch"
          className="ms-auto max-w-full"
          gap={1}
          justify="end"
        >
          {actions}
        </HStack>
      </HStack>
      <VStack className={nestGeometry.itemInset({ className: "pt-6" })} gap={6}>
        {message}
        {children}
      </VStack>
    </ContentFieldset>
  );
};
