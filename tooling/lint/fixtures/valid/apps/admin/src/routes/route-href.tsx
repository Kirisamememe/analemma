import type { ReactNode } from "react";

import { Link } from "@analemma/ui/primitives/navigation/link";

type Props = {
  /** router が組み立てた行き先。 */
  readonly href: string;
  /** リンクの文言。 */
  readonly label: string;
};

/** 動的な行き先と外部 URL・フラグメントを使う画面。 */
export const RouteHref = ({ href, label }: Props): ReactNode => (
  <>
    <Link href={href}>{label}</Link>
    <Link href="https://example.com">{label}</Link>
    <Link href="#section">{label}</Link>
  </>
);
