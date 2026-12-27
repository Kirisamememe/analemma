import type { contract } from "@analemma/contract";
import type { ImageDirectiveOptions } from "@analemma/directives";
import type { ImageDrawing } from "@analemma/directives/editor";
import type { MarkdownEditor } from "@analemma/markdown-editor";
import type { Markdown } from "@analemma/markdown-html";
import type { TextProps } from "@analemma/ui/typography";

/** feature が参照する、自作の package の型。 */
export type OwnPackages = [
  typeof contract,
  ImageDirectiveOptions,
  ImageDrawing,
  MarkdownEditor,
  Markdown,
  TextProps,
];
