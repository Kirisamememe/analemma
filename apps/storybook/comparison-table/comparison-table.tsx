import type { ReactNode } from "react";

import { Text } from "@analemma/ui/typography";

/** 見出しでまとめた列。 */
type ColumnGroup = {
  /** まとめる見出し。 */
  label: string;
  /** 列の見出し。 */
  columns: readonly string[];
};

/** `ComparisonTable` に渡す値。 */
type Props = {
  /** 列の組。 */
  groups: readonly [ColumnGroup, ...ColumnGroup[]];
  /** 見本の行(`ComparisonRow`)。 */
  children: ReactNode;
};

/** 部品の見本を、行と列で見比べる表。 */
export const ComparisonTable = ({ groups, children }: Props): ReactNode => (
  <div className="max-w-story-table overflow-x-auto p-1">
    <table className="border-separate border-spacing-x-4 border-spacing-y-3 whitespace-nowrap">
      <thead>
        <tr>
          <td aria-hidden="true" />
          {groups.map(({ label, columns }) => (
            <th
              className="separator-b pb-1 text-start"
              colSpan={columns.length}
              key={label}
              scope="colgroup"
            >
              <Text as="div" variant="caption-bold">
                {label}
              </Text>
            </th>
          ))}
        </tr>
        <tr>
          <td aria-hidden="true" />
          {groups.flatMap(({ label, columns }) =>
            columns.map((column) => (
              <th className="text-start" key={`${label}-${column}`} scope="col">
                <Text as="div" tone="muted" variant="caption">
                  {column}
                </Text>
              </th>
            )),
          )}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </div>
);
