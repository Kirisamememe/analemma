import { type ReactNode, useCallback, useContext, useRef } from "react";
import { Input, NumberFieldStateContext } from "react-aria-components";

import { typography } from "@analemma/ui/typography";

/** 数値を打ち込む入力欄に渡す値。 */
type NumberInputProps = {
  /** フォームが持つ確定済みの数値。 */
  committed: number | undefined;
  /** 未確定の入力の有無が変わったときに呼ぶ関数。 */
  onUncommittedChange?: ((uncommitted: boolean) => void) | undefined;
};

/** 確定前の入力を見分けられる、数値を打ち込む入力欄。 */
export const NumberInput = ({
  committed,
  onUncommittedChange,
}: NumberInputProps): ReactNode => {
  const state = useContext(NumberFieldStateContext);
  const reported = useRef(false);
  const callback = useRef(onUncommittedChange);

  const uncommitted =
    committed !== undefined &&
    state !== null &&
    (!Object.is(committed, state.numberValue) ||
      (Number.isNaN(committed) && state.inputValue !== ""));

  const syncCallback = (node: HTMLSpanElement | null): void => {
    if (node !== null) callback.current = onUncommittedChange;
  };

  const syncUncommitted = useCallback(
    (input: HTMLInputElement | null): void => {
      const next = input !== null && uncommitted;

      if (reported.current === next) return;

      reported.current = next;
      callback.current?.(next);
    },
    [uncommitted],
  );

  return (
    <>
      <span aria-hidden="true" hidden ref={syncCallback} />
      <Input
        ref={syncUncommitted}
        className={typography({
          role: "body",
          className:
            "min-w-0 flex-1 px-3 @max-3xs/nested-form:px-1 tabular-nums outline-hidden",
        })}
      />
    </>
  );
};
