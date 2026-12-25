import {
  type ReactNode,
  type Ref,
  useContext,
  useImperativeHandle,
} from "react";
import { Group, Input, NumberFieldStateContext } from "react-aria-components";

import { fieldControl } from "@analemma/ui/primitives/form-fields/field-control";
import type { UncommittedInputHandle } from "@analemma/ui/primitives/form-fields/parts/uncommitted-input";
import { typography } from "@analemma/ui/typography";

import { StepButton } from "./step-button";

type Props = {
  /** フォームが持つ確定済みの数値。 */
  committed: number | undefined;
  /** 確定前の入力があるかを尋ねるための ref。 */
  uncommittedRef?: Ref<UncommittedInputHandle> | undefined;
};

/** 数値を打ち込む欄と増減ボタンを1つの枠に収め、確定前の入力を見分ける入力。 */
export const NumberInput = ({
  committed,
  uncommittedRef,
}: Props): ReactNode => {
  const state = useContext(NumberFieldStateContext);

  const uncommitted =
    committed !== undefined &&
    state !== null &&
    (!Object.is(committed, state.numberValue) ||
      (Number.isNaN(committed) && state.inputValue !== ""));

  useImperativeHandle(
    uncommittedRef,
    () => ({ isUncommitted: () => uncommitted }),
    [uncommitted],
  );

  return (
    <Group
      className={fieldControl({
        className:
          "flex h-field items-stretch overflow-hidden focus-within:focus-ring",
      })}
    >
      <Input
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
