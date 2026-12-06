import { useId, type ReactNode } from "react";

import { Cluster, Text } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { typography } from "@analemma/ui/typography";

import { Branch } from "./branch";
import { ContentFieldset } from "./content-fieldset";
import { GroupMarker } from "./group-marker";
import { nestGeometry } from "./nest-geometry";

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
      <Cluster
        align="stretch"
        className={nestGeometry.columnGap()}
        gap={0}
        wrap={false}
      >
        <GroupMarker kind={kind} inGroup={inGroup} invalid={invalid} />
        <span
          id={titleId}
          className={merge(
            "self-center wrap-anywhere",
            invalid && "text-danger",
            typography({ role: "section" }),
          )}
        >
          {label}
        </span>
      </Cluster>
      <Cluster
        align="stretch"
        className={nestGeometry.columnGap()}
        gap={0}
        wrap={false}
      >
        <span aria-hidden="true" className={nestGeometry.indentColumn()} />
        <div className="min-w-0 grow">
          {message}
          {children}
        </div>
      </Cluster>
    </ContentFieldset>
  );
};
