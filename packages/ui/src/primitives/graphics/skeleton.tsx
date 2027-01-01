import type { ReactNode, Ref } from "react";

import type { ClassName } from "@analemma/ui/merge";
import { tv } from "@analemma/ui/tv";

const skeleton = tv({
  slots: {
    box: "flex items-center",
    bar: "skeleton-animation block bg-surface-muted",
  },
  variants: {
    shape: {
      media: { box: "absolute inset-0", bar: "size-full" },
      text: { box: "h-5", bar: "h-3 rounded-xs" },
      caption: { box: "h-4.5", bar: "h-2.5 rounded-xs" },
      control: { box: "h-field", bar: "h-full rounded-control" },
      "control-sm": { box: "h-control-sm", bar: "h-full rounded-control" },
      chip: { box: "h-control-sm", bar: "h-full rounded-full" },
    },
    width: {
      xs: { bar: "w-16" },
      sm: { bar: "w-24" },
      md: { bar: "w-40" },
      lg: { bar: "w-64 max-w-full" },
      full: { box: "w-full", bar: "w-full" },
    },
  },
});

/** skeleton の1つに渡す値。 */
type Props = {
  /** なぞる中身(文字の1行、入力欄、ボタン、チップ、画像)。 */
  shape: "text" | "caption" | "control" | "control-sm" | "chip" | "media";
  /** 幅。 */
  width: "xs" | "sm" | "md" | "lg" | "full";
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** skeleton の要素の参照。 */
  ref?: Ref<HTMLSpanElement> | undefined;
};

/** 読み込む中身の形をなぞる skeleton(スクリーンリーダーには出さない)。 */
export const Skeleton = ({
  shape,
  width,
  className,
  ref,
}: Props): ReactNode => {
  const { box, bar } = skeleton({ shape, width });

  return (
    <span aria-hidden="true" className={box({ className })} ref={ref}>
      <span className={bar()} />
    </span>
  );
};
