import type { ReactNode } from "react";
import { Separator as AriaSeparator } from "react-aria-components";

/** 上下の領域を区切る横線。 */
export const Separator = (): ReactNode => (
  <AriaSeparator className="separator-t" />
);
