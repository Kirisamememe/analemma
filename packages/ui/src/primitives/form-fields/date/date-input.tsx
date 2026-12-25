import {
  type ReactNode,
  type Ref,
  useContext,
  useImperativeHandle,
} from "react";
import { useFocusWithin } from "react-aria";
import {
  DateFieldStateContext,
  DateInput as AriaDateInput,
  DateSegment,
} from "react-aria-components";

import { fieldControl } from "@analemma/ui/primitives/form-fields/field-control";
import type { UncommittedInputHandle } from "@analemma/ui/primitives/form-fields/parts/uncommitted-input";
import { typography } from "@analemma/ui/typography";

type Props = {
  /** focus が外れたときに呼ぶ関数。 */
  onBlur?: (incomplete: boolean) => void;
  /** 確定前の入力があるかを尋ねるための ref。 */
  uncommittedRef?: Ref<UncommittedInputHandle> | undefined;
};

/** キーボードで日付の segment を編集する入力。 */
export const DateInput = ({ onBlur, uncommittedRef }: Props): ReactNode => {
  const state = useContext(DateFieldStateContext);

  const segments =
    state?.segments.filter((segment) => segment.isEditable) ?? [];

  const incomplete =
    segments.some((segment) => segment.isPlaceholder) &&
    segments.some((segment) => !segment.isPlaceholder);

  useImperativeHandle(
    uncommittedRef,
    () => ({ isUncommitted: () => incomplete }),
    [incomplete],
  );

  const {
    focusWithinProps: { onBlur: blurWithin, onFocus: focusWithin },
  } = useFocusWithin({
    onBlurWithin: () => {
      onBlur?.(incomplete);
    },
  });

  return (
    <div onBlur={blurWithin} onFocus={focusWithin}>
      <AriaDateInput
        className={fieldControl({
          className: [
            "flex h-field items-center px-2 tabular-nums focus-within:focus-ring",
            typography({ role: "body" }),
          ],
        })}
      >
        {(segment) => (
          <DateSegment
            className="rounded-xs px-1 outline-hidden is-focused:focus-ring-inset is-placeholder:text-fg-muted"
            segment={segment}
          />
        )}
      </AriaDateInput>
    </div>
  );
};
