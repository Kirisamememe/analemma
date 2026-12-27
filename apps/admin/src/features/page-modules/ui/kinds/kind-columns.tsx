import type { ReactNode } from "react";

/** 種類のカードの並びに渡す値。 */
type Props = {
  /** 並べるカードの、種類の名前と中身。 */
  cards: readonly {
    /** 種類の名前。 */
    readonly name: string;
    /** カード。 */
    readonly card: ReactNode;
  }[];
};

/** 高さの違うカードを、幅に合わせて1〜3列に詰めて並べる。 */
export const KindColumns = ({ cards }: Props): ReactNode => (
  <ul
    className="-mt-3 gap-3 @sm:columns-2 @md:columns-3"
    role="list" // VoiceOver に一覧として読ませる
  >
    {cards.map(({ name, card }) => (
      <li key={name} className="break-inside-avoid pt-3">
        {card}
      </li>
    ))}
  </ul>
);
