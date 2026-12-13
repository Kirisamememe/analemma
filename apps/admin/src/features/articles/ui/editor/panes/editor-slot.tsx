import type { ReactNode, Ref } from "react";

/** エディタを付ける場所に渡す値。 */
type Props = {
  /** エディタを付ける要素。 */
  ref: Ref<HTMLDivElement>;
};

/** エディタを付ける場所。 */
export const EditorSlot = ({ ref }: Props): ReactNode => (
  <div className="isolate grid h-full min-h-0 *:min-h-0" ref={ref} />
);
