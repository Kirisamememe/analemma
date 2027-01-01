import type { ThemeVariable } from "./variables";

/** 変数を fallback 付きで読む `var()` を作る。 */
export const cssValue = (variable: ThemeVariable): string => {
  if ("value" in variable) {
    return `var(${variable.name}, ${variable.value})`;
  }

  const { fallback } = variable;

  return `var(${variable.name}, ${fallback === "inherit" ? "inherit" : cssValue(fallback)})`;
};
