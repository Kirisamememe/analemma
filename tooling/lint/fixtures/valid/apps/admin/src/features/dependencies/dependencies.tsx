import type { ReactNode } from "react";

import { Text } from "@analemma/ui/typography";

import type { Dependencies } from "./dependencies";

/** feature の部品の形。 */
export type Feature = (dependencies: Dependencies) => ReactNode;

/** 見出しに渡す値。 */
type Props = {
  /** 見出しの文言。 */
  readonly title: string;
  /** 見出しの下の説明。 */
  readonly lead: string;
};

/** セキュリティの見出し。 */
export const Heading = ({ title, lead }: Props): ReactNode => (
  <>
    <Text variant="page">{title}</Text>
    <Text>{lead}</Text>
  </>
);
