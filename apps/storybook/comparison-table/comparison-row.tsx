import type { ReactNode } from "react";

import { Text } from "@analemma/ui/typography";

/** `ComparisonRow` に渡す値。 */
type Props = {
  /** 行の見出し。 */
  name: string;
  /** 行の終わりに添える説明。 */
  note?: string;
  /** 列ごとの見本(`ComparisonCell`)。 */
  children: ReactNode;
};

/** 見比べる表の1行。 */
export const ComparisonRow = ({ name, note, children }: Props): ReactNode => (
  <tr>
    <th className="text-start" scope="row">
      <Text as="div" tone="muted" variant="caption">
        {name}
      </Text>
    </th>
    {children}
    {note !== undefined && (
      <td>
        <Text as="div" tone="muted" variant="caption">
          {note}
        </Text>
      </td>
    )}
  </tr>
);
