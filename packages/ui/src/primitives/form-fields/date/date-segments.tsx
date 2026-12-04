import { useCallback, useContext, useRef, type ReactNode } from "react";
import { useFocusWithin } from "react-aria";
import {
  DateFieldStateContext,
  DateInput as AriaDateInput,
  DateSegment,
} from "react-aria-components";

import { fieldControl } from "@analemma/ui/primitives/form-fields/field-control";
import { typography } from "@analemma/ui/typography";

type DateSegmentsProps = {
  /** focus が外れたときに呼ぶ関数。 */
  onBlur?: (incomplete: boolean) => void;
  /** 未確定の入力の有無が変わったときに呼ぶ関数。 */
  onUncommittedChange?: ((uncommitted: boolean) => void) | undefined;
};

/** キーボードで日付の segment を編集する入力。 */
export const DateSegments = ({
  onBlur,
  onUncommittedChange,
}: DateSegmentsProps): ReactNode => {
  const state = useContext(DateFieldStateContext);
  const reported = useRef(false);
  const callback = useRef(onUncommittedChange);

  const segments =
    state?.segments.filter((segment) => segment.isEditable) ?? [];

  const incomplete =
    segments.some((segment) => segment.isPlaceholder) &&
    segments.some((segment) => !segment.isPlaceholder);

  const syncCallback = (node: HTMLSpanElement | null): void => {
    if (node !== null) callback.current = onUncommittedChange;
  };

  const syncUncommitted = useCallback(
    (node: HTMLDivElement | null): void => {
      const next = node !== null && incomplete;

      if (reported.current === next) return;

      reported.current = next;
      callback.current?.(next);
    },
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
    <div ref={syncUncommitted} onBlur={blurWithin} onFocus={focusWithin}>
      <span aria-hidden="true" hidden ref={syncCallback} />
      <AriaDateInput
        className={fieldControl({
          className: [
            "flex h-field items-center px-2 tabular-nums @max-3xs/nested-form:px-1 focus-within:focus-ring",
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
