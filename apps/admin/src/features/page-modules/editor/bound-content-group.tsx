import type { ReactNode } from "react";

import { ContentGroup, type ContentGroupProps } from "../ui/content-group";

import { useServerError } from "@/components/forms";

/** 誤りを購読する group・repeat に渡す値。 */
type BoundContentGroupProps = Omit<ContentGroupProps, "error"> & {
  /** 誤りを購読する項目の場所。 */
  name: string;
};

/** 自分の場所の誤りだけを購読して、group と repeat を描く。 */
export const BoundContentGroup = ({
  name,
  kind,
  label,
  inGroup = false,
  children,
}: BoundContentGroupProps): ReactNode => {
  const error = useServerError(name);

  return (
    <ContentGroup error={error} inGroup={inGroup} kind={kind} label={label}>
      {children}
    </ContentGroup>
  );
};
