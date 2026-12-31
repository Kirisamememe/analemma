import { createElement } from "react";

/** 題をレンダリングした結果。 */
export type Rendered = ReturnType<typeof createElement>;

createElement("p");
