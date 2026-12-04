import type { ReactNode } from "react";

import { tv } from "@analemma/ui/tv";

import type { CoverSource } from "./logic/cover-source";

const coverImage = tv({
  base: "object-cover",
  variants: {
    place: {
      card: "h-40 w-60 rounded-xs",
      row: "size-full",
    },
  },
});

const SIZES = { card: "15rem", row: "5rem" } as const; // 出す枠の幅の最大

type Props = {
  /** 出す画像。 */
  source: CoverSource;
  /** 出す場所(下書きのカードか、記事の行か)。 */
  place: "card" | "row";
};

/** 記事のカバーの画像(幅の違う候補から、ブラウザが枠の幅に合うものを選ぶ)。 */
export const CoverImage = ({ source, place }: Props): ReactNode => (
  <img
    alt=""
    className={coverImage({ place })}
    decoding="async"
    height={source.smallest.height}
    loading="lazy"
    sizes={SIZES[place]}
    src={source.smallest.url}
    srcSet={source.srcSet}
    width={source.smallest.width}
  />
);
