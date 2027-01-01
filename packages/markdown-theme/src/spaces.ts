import { cssValue } from "./css-value";
import { markdownVariables } from "./variables";

/** 余白の単位を整数倍する CSS の式を作る。 */
export const spaces = (count: number): string =>
  `calc(${cssValue(markdownVariables.space)} * ${String(count)})`;
