import type { ReactNode } from "react";
import { CheckboxButton } from "react-aria-components";

import type { ClassName } from "@analemma/ui/merge";
import { typography } from "@analemma/ui/typography";

import { CheckMark } from "./check-mark";
import { checkboxBox } from "./choice-mark-style";

type Props = {
  /** 箱に添えるテキスト。 */
  label: string;
  /** テキストの後ろに添える補足(「必須」や件数)。 */
  children?: ReactNode;
  /** 外から足すクラス名。 */
  className?: ClassName | undefined;
};

/** 箱とテキストを並べ、どちらを押してもチェックを切り替える入力。 */
export const CheckboxInput = ({
  label,
  children,
  className,
}: Props): ReactNode => (
  <CheckboxButton
    className={typography({
      role: "label",
      className: [
        "group flex cursor-default items-start gap-2 py-0.5 text-fg is-disabled:state-disabled",
        className,
      ],
    })}
  >
    <span aria-hidden="true" className="flex h-5 shrink-0 items-center">
      <span className={checkboxBox()}>
        <CheckMark />
      </span>
    </span>
    <span className="min-w-0 wrap-anywhere">{label}</span> {children}
  </CheckboxButton>
);
