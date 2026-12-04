import type { ReactNode } from "react";

import {
  RepeatItemCard,
  type RepeatItemCardProps,
} from "../../ui/repeat/repeat-item-card";

import { useServerError } from "@/components/forms";

/** 誤りを購読する repeat の要素の枠に渡す値。 */
type BoundRepeatItemCardProps = Omit<RepeatItemCardProps, "error"> & {
  /** 誤りを購読する要素の場所。 */
  name: string;
};

/** 自分の場所の誤りだけを購読して、repeat の要素の枠を描く。 */
export const BoundRepeatItemCard = ({
  name,
  label,
  actions,
  children,
}: BoundRepeatItemCardProps): ReactNode => {
  const error = useServerError(name);

  return (
    <RepeatItemCard actions={actions} error={error} label={label}>
      {children}
    </RepeatItemCard>
  );
};
