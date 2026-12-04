import { useId, type ReactNode } from "react";

import { Text } from "@analemma/ui/layout";
import { tv } from "@analemma/ui/tv";
import { typography } from "@analemma/ui/typography";

import { Branch } from "./branch";
import { ContentFieldset } from "./content-fieldset";
import { GroupMarker } from "./group-marker";
import { NEST_GEOMETRY } from "./nest-geometry";

const group = tv({
  base: "self-center wrap-anywhere",
  variants: { invalid: { true: "text-danger" } },
});

const headingRow = tv({
  base: ["flex items-stretch", NEST_GEOMETRY.columnGap],
});

const bodyRow = tv({
  base: ["flex", NEST_GEOMETRY.columnGap],
});

const indent = tv({
  base: NEST_GEOMETRY.indentColumn,
});

/** group と repeat のまとまりに渡す値。 */
export type ContentGroupProps = {
  /** 見出しの名前。 */
  label: string;
  /** まとまりに結び付いた誤り。 */
  error: string | undefined;
  /** 項目の型。 */
  kind: "group" | "repeat";
  /** 親の group から見出しに枝をつなぐか。 */
  inGroup?: boolean;
  /** まとまりの中身。 */
  children: ReactNode;
};

/** group と repeat に、見出しの名前と誤りの説明を結び付ける。 */
export const ContentGroup = ({
  label,
  error,
  kind,
  inGroup = false,
  children,
}: ContentGroupProps): ReactNode => {
  const titleId = useId();
  const errorId = useId();
  const invalid = error !== undefined;

  const message = invalid && (
    <Branch parent={kind}>
      <div id={errorId} role="alert">
        <Text tone="danger" variant="caption">
          {error}
        </Text>
      </div>
    </Branch>
  );

  return (
    <ContentFieldset titleId={titleId} errorId={errorId} invalid={invalid}>
      <div className={headingRow()}>
        <GroupMarker kind={kind} inGroup={inGroup} invalid={invalid} />
        <span
          id={titleId}
          className={group({
            invalid,
            className: typography({ role: "section" }),
          })}
        >
          {label}
        </span>
      </div>
      <div className={bodyRow()}>
        <span aria-hidden="true" className={indent()} />
        <div className="min-w-0 grow">
          {message}
          {children}
        </div>
      </div>
    </ContentFieldset>
  );
};
