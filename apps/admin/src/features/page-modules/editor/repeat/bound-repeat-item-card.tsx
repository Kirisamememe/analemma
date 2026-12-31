import type { ReactNode } from "react";

import {
  RepeatItemCard,
  type RepeatItemCardProps,
} from "../../ui/repeat/repeat-item-card";

import { useServerError } from "@/components/forms";

/** エラーを購読する repeat の要素の枠に渡す値。 */
type Props = Omit<RepeatItemCardProps, "error"> & {
  /** エラーを購読する要素の場所。 */
  name: string;
};

/** 自分の場所のエラーだけを購読して、repeat の要素の枠をレンダリングする。 */
export const BoundRepeatItemCard = ({
  name,
  label,
  actions,
  children,
}: Props): ReactNode => {
  const error = useServerError(name);

  return (
    <RepeatItemCard actions={actions} error={error} label={label}>
      {children}
    </RepeatItemCard>
  );
};
