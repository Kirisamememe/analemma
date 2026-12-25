import { EditorView } from "@codemirror/view";
import type { Root } from "hast";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";

/** 自作の Markdown の package の中で使うライブラリ。 */
export const libraries = [EditorView, toJsxRuntime];
/** HTML の木。 */
export type Tree = Root;
