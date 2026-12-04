import { useId, type ReactNode } from "react";

import { Text } from "@analemma/ui/layout";
import { tv } from "@analemma/ui/tv";

import { ContentFieldset } from "../content-fieldset";
import { NEST_GEOMETRY } from "../nest-geometry";

const bar = tv({
  base: [
    "flex min-h-10 flex-wrap items-start py-1 pe-1",
    "rounded-control bg-surface-muted",
    NEST_GEOMETRY.barGap,
    NEST_GEOMETRY.itemInset,
  ],
});

const body = tv({
  base: ["flex flex-col gap-6 pt-4", NEST_GEOMETRY.itemInset],
});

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
    <div id={errorId} role="alert">
      <Text tone="danger" variant="caption">
        {error}
      </Text>
    </div>
  );

  return (
    <ContentFieldset titleId={titleId} errorId={errorId} invalid={invalid}>
      <div className={bar()}>
        <div className="self-start py-1.5" id={titleId}>
          <Text variant="label" tone={labelTone}>
            {label}
          </Text>
        </div>
        <div className="ms-auto flex max-w-full flex-wrap justify-end gap-1">
          {actions}
        </div>
      </div>
      <div className={body()}>
        {message}
        {children}
      </div>
    </ContentFieldset>
  );
};
