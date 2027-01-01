import type { ReactNode } from "react";

import { ContentGroup, type ContentGroupProps } from "../ui/content-group";

import { useChangedLabel, useServerError } from "@/components/forms";

/** エラーを購読する group・repeat に渡す値。 */
type Props = Omit<ContentGroupProps, "changedLabel" | "error"> & {
  /** エラーを購読するフィールドの場所。 */
  name: string;
};

/** 自分の場所のエラーだけを購読して、group と repeat をレンダリングする。 */
export const BoundContentGroup = ({
  name,
  kind,
  label,
  inGroup = false,
  children,
}: Props): ReactNode => {
  const error = useServerError(name);

  return (
    <ContentGroup
      changedLabel={useChangedLabel(name)}
      error={error}
      inGroup={inGroup}
      kind={kind}
      label={label}
    >
      {children}
    </ContentGroup>
  );
};
