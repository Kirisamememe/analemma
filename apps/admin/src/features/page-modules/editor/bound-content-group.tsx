import type { ReactNode } from "react";

import { ContentGroup, type ContentGroupProps } from "../ui/content-group";

import { useServerError } from "@/components/forms";

type GroupWithoutError<Props> = Props extends unknown
  ? Omit<Props, "error">
  : never;

/** 誤りを購読するまとまりに渡す値。 */
type BoundContentGroupProps = GroupWithoutError<ContentGroupProps> & {
  /** 誤りを購読する項目の場所。 */
  name: string;
};

/** 自分の場所の誤りだけを購読して、まとまりを描く。 */
export const BoundContentGroup = (props: BoundContentGroupProps): ReactNode => {
  const error = useServerError(props.name);

  if (props.kind === "item") {
    return (
      <ContentGroup
        actions={props.actions}
        error={error}
        kind="item"
        label={props.label}
      >
        {props.children}
      </ContentGroup>
    );
  }

  return (
    <ContentGroup
      error={error}
      inGroup={props.inGroup === true}
      kind={props.kind}
      label={props.label}
    >
      {props.children}
    </ContentGroup>
  );
};
