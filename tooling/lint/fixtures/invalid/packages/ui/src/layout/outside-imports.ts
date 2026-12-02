import type { ReactNode } from "react";
import { useDrop } from "react-aria";

import { tv as parentTv } from "../tv";
import { gap } from "./gap";

/** layout が import するもの。 */
export const imports = [useDrop, gap, parentTv];
/** layout が受ける子。 */
export type Children = ReactNode;
