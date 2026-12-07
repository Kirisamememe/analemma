import type { ReactNode } from "react";

import { Link } from "@analemma/ui/primitives/navigation/link";

type Props = {
  /** 対象の ID。 */
  readonly id: string;
  /** リンクの文言。 */
  readonly label: string;
};

/** href にパス文字列を直書きしている画面。 */
export const HardcodedHref = ({ id, label }: Props): ReactNode => (
  <>
    <Link href="/images">{label}</Link>
    <Link href={"/articles"}>{label}</Link>
    <Link href={`/images/${id}`}>{label}</Link>
  </>
);
