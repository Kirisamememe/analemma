import { type ReactNode, useCallback, useContext, useRef } from "react";
import { Group, Input, NumberFieldStateContext } from "react-aria-components";

import { fieldControl } from "@analemma/ui/primitives/form-fields/field-control";
import { typography } from "@analemma/ui/typography";

import { StepButton } from "./step-button";

type Props = {
  /** フォームが持つ確定済みの数値。 */
  committed: number | undefined;
  /** 未確定の入力の有無が変わったときに呼ぶ関数。 */
  onUncommittedChange?: ((uncommitted: boolean) => void) | undefined;
};

/** 数値を打ち込む欄と増減ボタンを1つの枠に収め、確定前の入力を見分ける入力。 */
export const NumberInput = ({
  committed,
  onUncommittedChange,
}: Props): ReactNode => {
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
    <Group
      className={fieldControl({
        className:
          "flex h-field items-stretch overflow-hidden focus-within:focus-ring",
      })}
    >
      <span aria-hidden="true" hidden ref={syncCallback} />
      <Input
        ref={syncUncommitted}
        className={typography({
          role: "body",
          className: "min-w-0 flex-1 px-3 tabular-nums outline-hidden",
        })}
      />
      <StepButton slot="decrement" />
      <StepButton slot="increment" />
    </Group>
  );
};
