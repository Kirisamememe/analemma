import type { ReactNode } from "react";

import { Text } from "@analemma/ui/typography";

type Props = {
  /** 選択中の画像のタイトル。 */
  label: string;
};

/** フッターで長いタイトルを1行に収め、選択が変わったことを知らせる。 */
export const ImageSelectionStatus = ({ label }: Props): ReactNode => (
  <Text
    as="output"
    className={["max-w-48 md:max-w-80", "rounded-control bg-surface px-2 py-1"]}
    title={label}
    tone="muted"
    truncate
    variant="caption"
  >
    {label}
  </Text>
);
