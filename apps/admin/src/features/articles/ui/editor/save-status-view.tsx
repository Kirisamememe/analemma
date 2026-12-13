import type { ReactNode } from "react";

import { HStack } from "@analemma/ui/layout";
import { Icon, type IconName } from "@analemma/ui/primitives/graphics";
import { VisuallyHidden } from "@analemma/ui/primitives/visually-hidden";
import { Text } from "@analemma/ui/typography";

const ICONS = {
  Saving: "cloud-upload",
  SavedOnServer: "cloud-check",
  SavedInBrowser: "monitor",
  Failed: "cloud-alert",
} as const satisfies Record<string, IconName>;

/** 書きかけの保存の状態の表示に渡す値。 */
type Props = {
  /** 保存の進み具合と保存先。 */
  state: keyof typeof ICONS;
  /** 保存の状態を言葉で表す文(読み上げにだけ渡す)。 */
  label: string;
  /** アイコンに添えて画面に出す、日時か失敗の短い文。 */
  text?: string | undefined;
  /** `text` が日時のときの、ISO 8601 の日時。 */
  dateTime?: string | undefined;
};

/** 書きかけの保存の状態を、アイコンと、日時か失敗の短い文で示す。 */
export const SaveStatusView = ({
  state,
  label,
  text,
  dateTime,
}: Props): ReactNode => {
  const failed = state === "Failed";
  const tone = failed ? "danger" : "muted";

  const shown =
    dateTime === undefined ? text : <time dateTime={dateTime}>{text}</time>;

  return (
    <HStack as="span" gap={1.5} wrap={false}>
      <Icon
        className={failed ? "text-danger" : "text-fg-muted"}
        name={ICONS[state]}
        size="sm"
      />
      <VisuallyHidden>{label}</VisuallyHidden>
      {text !== undefined && (
        <Text
          aria-hidden
          as="span"
          numeric
          tone={tone}
          truncate
          variant="caption"
        >
          {shown}
        </Text>
      )}
    </HStack>
  );
};
