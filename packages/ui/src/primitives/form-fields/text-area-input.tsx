import type { ReactNode, Ref } from "react";
import { TextArea } from "react-aria-components";

import { typography } from "@analemma/ui/typography";

import { fieldControl } from "./field-control";

type Props = {
  /** 文字の数の上限。 */
  maxLength?: number | undefined;
  /** 空欄のときに表示する入力例。 */
  placeholder?: string | undefined;
  /** 入力欄の要素。 */
  ref?: Ref<HTMLTextAreaElement> | undefined;
};

/** 長いテキストを入力する部品。 */
export const TextAreaInput = ({
  maxLength,
  placeholder,
  ref,
}: Props): ReactNode => (
  <TextArea
    className={fieldControl({
      className: ["resize-y px-3 py-2", typography({ role: "body-long" })],
    })}
    maxLength={maxLength}
    placeholder={placeholder}
    ref={ref}
    rows={4}
  />
);
