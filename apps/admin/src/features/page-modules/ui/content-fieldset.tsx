import type { ReactNode } from "react";

type ContentFieldsetProps = {
  /** 見出しの ID。 */
  titleId: string;
  /** 誤りの文の ID。 */
  errorId: string;
  /** まとまりに結び付いた誤りがあるか。 */
  invalid: boolean;
  /** まとまりの見出しと中身。 */
  children: ReactNode;
};

/** まとまりに見出しと誤りの説明を結び付ける fieldset。 */
export const ContentFieldset = ({
  titleId,
  errorId,
  invalid,
  children,
}: ContentFieldsetProps): ReactNode => (
  <fieldset
    aria-describedby={invalid ? errorId : undefined}
    aria-labelledby={titleId}
    className="min-w-0 outline-hidden focus-visible:*:first:focus-ring"
    data-invalid={invalid || undefined}
    tabIndex={invalid ? -1 : undefined}
  >
    {children}
  </fieldset>
);
