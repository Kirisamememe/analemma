import type { ReactNode } from "react";

/** レンダリングされると focus を受け取る、DOM の入力欄。 */
export const FocusedInput = (): ReactNode => <input autoFocus type="text" />;
