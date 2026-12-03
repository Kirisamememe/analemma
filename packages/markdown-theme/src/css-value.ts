import type { ThemeVariable } from "./variables";

/** 変数を、代わりの値と一緒に読む CSS の値を作る。 */
export const cssValue = (variable: ThemeVariable): string => {
  if ("value" in variable) {
    return `var(${variable.name}, ${variable.value})`;
  }

  const { fallback } = variable;

  return `var(${variable.name}, ${fallback === "inherit" ? "inherit" : cssValue(fallback)})`;
};
