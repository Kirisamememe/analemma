import { markdownVariables } from "./variables";

/** 既定の値を置く CSS(`theme.css` の中身)を作る。 */
export const themeCss = (): string => {
  const declarations = Object.values(markdownVariables).flatMap((variable) =>
    "value" in variable ? [`    ${variable.name}: ${variable.value};`] : [],
  );

  return ["@layer theme {", "  :root {", ...declarations, "  }", "}", ""].join(
    "\n",
  );
};
