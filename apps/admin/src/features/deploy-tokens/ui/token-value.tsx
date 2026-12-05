import { type ReactNode, useId } from "react";

import { Stack } from "@analemma/ui/layout";
import { merge } from "@analemma/ui/merge";
import { typography } from "@analemma/ui/typography";

/** トークンの値の表示に渡す値。 */
type TokenValueProps = {
  /** 値の上に出す、ラベルの文。 */
  label: string;
  /** 表示するトークンの値。 */
  value: string;
};

/** 発行したトークンの値を、等幅の字体で、focus したら全体を選ぶ読み取り専用の欄に出す。 */
export const TokenValue = ({ label, value }: TokenValueProps): ReactNode => {
  const id = useId();

  return (
    <Stack gap={1.5}>
      <label
        className={merge(
          "wrap-anywhere text-fg",
          typography({ role: "label" }),
        )}
        htmlFor={id}
      >
        {label}
      </label>
      <textarea
        className={merge(
          "block field-sizing-content w-full resize-none",
          "rounded-control border bg-surface-muted px-3 py-2",
          "font-mono wrap-anywhere text-fg",
          "outline-hidden focus-visible:focus-ring",
          typography({ role: "body" }),
        )}
        id={id}
        onFocus={(event) => {
          event.currentTarget.select();
        }}
        readOnly
        spellCheck={false}
        value={value}
      />
    </Stack>
  );
};
