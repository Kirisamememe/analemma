import type { ReactNode } from "react";

import { Icon } from "@analemma/ui/primitives/graphics";
import { tv } from "@analemma/ui/tv";

const prints = tv({
  slots: {
    stack: "isolate flex h-10 w-16 shrink-0 items-center pl-1",
    tile: "size-10 shrink-0 rounded-xs bg-surface object-cover shadow-control",
    empty:
      "flex size-10 items-center justify-center rounded-xs bg-surface-muted text-fg-muted",
  },
  variants: {
    layer: {
      back: { tile: "-rotate-6" },
      front: { tile: "-ml-4 rotate-3" },
    },
  },
});

type Props = {
  /** タグを付けた画像のプレビュー。 */
  sources: string[];
};

/** タグの名前に添える画像の見本。 */
export const TagPrints = ({ sources }: Props): ReactNode => (
  <span aria-hidden="true" className={prints().stack()}>
    {sources.length === 0 && (
      <span className={prints().empty()}>
        <Icon name="image" size="sm" />
      </span>
    )}
    {sources.slice(0, 2).map((src, index) => (
      <img
        alt=""
        key={src}
        src={src}
        className={prints({ layer: index === 0 ? "back" : "front" }).tile()}
      />
    ))}
  </span>
);
