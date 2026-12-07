import { useId, type ReactNode } from "react";

import { Cluster, VStack } from "@analemma/ui/layout";
import { Text } from "@analemma/ui/typography";

import { ContentFieldset } from "../content-fieldset";
import { nestGeometry } from "../nest-geometry";

/** repeat の要素の枠に渡す値。 */
export type RepeatItemCardProps = {
  /** 要素の見出しの名前。 */
  label: string;
  /** 要素に結び付いた誤り。 */
  error: string | undefined;
  /** 要素の帯に置く操作。 */
  actions: ReactNode;
  /** 要素の中身。 */
  children: ReactNode;
};

/** repeat の1つの要素を帯と操作付きの枠で包む。 */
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
      <Cluster
        align="start"
        className={nestGeometry.itemBar({
          className: ["min-h-10 py-1 pe-1", "rounded-control bg-surface-muted"],
        })}
        gap={0}
      >
        <div className="self-start py-1.5" id={titleId}>
          <Text variant="label" tone={labelTone}>
            {label}
          </Text>
        </div>
        <Cluster
          align="stretch"
          className="ms-auto max-w-full"
          gap={1}
          justify="end"
        >
          {actions}
        </Cluster>
      </Cluster>
      <VStack className={nestGeometry.itemInset({ className: "pt-4" })} gap={6}>
        {message}
        {children}
      </VStack>
    </ContentFieldset>
  );
};
