import type { ReactNode, Ref } from "react";

import { type ClassName, merge } from "@analemma/ui/merge";

/** 入力欄や操作のまとまりに渡す値。 */
type Props = {
  /** 要素の ID。 */
  id?: string | undefined;
  /** 中の入力欄や操作をまとめて無効にするか。 */
  isDisabled?: boolean | undefined;
  /** まとまりに結び付いた誤りがあるか。 */
  isInvalid?: boolean | undefined;
  /** 中身の操作や読み上げをまとめて止めるか。 */
  inert?: boolean | undefined;
  /** focus の順序。 */
  tabIndex?: number | undefined;
  /** アクセシブルな名前。 */
  "aria-label"?: string | undefined;
  /** 名前になる見出しの ID。 */
  "aria-labelledby"?: string | undefined;
  /** 説明や誤りの文の ID。 */
  "aria-describedby"?: string | undefined;
  /** 読み上げから隠すか。 */
  "aria-hidden"?: boolean | undefined;
  /** 呼び出し元が足す class。 */
  className?: ClassName | undefined;
  /** fieldset 要素の参照。 */
  ref?: Ref<HTMLFieldSetElement> | undefined;
  /** まとまりの見出しと中身。 */
  children: ReactNode;
};

/** 入力欄や操作をまとめる fieldset。 */
export const Fieldset = ({
  id,
  isDisabled,
  isInvalid,
  inert,
  tabIndex,
  "aria-label": ariaLabel,
  "aria-labelledby": labelledBy,
  "aria-describedby": describedBy,
  "aria-hidden": ariaHidden,
  className,
  ref,
  children,
}: Props): ReactNode => (
  <fieldset
    aria-describedby={describedBy}
    aria-hidden={ariaHidden}
    aria-label={ariaLabel}
    aria-labelledby={labelledBy}
    className={merge("min-w-0", className)}
    data-invalid={isInvalid === true ? true : undefined}
    disabled={isDisabled}
    id={id}
    inert={inert}
    ref={ref}
    tabIndex={tabIndex}
  >
    {children}
  </fieldset>
);
