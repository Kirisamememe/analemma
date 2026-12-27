import { parser } from "@lezer/markdown";
import { toString } from "mdast-util-to-string";

/** 自作の Markdown の package の中で使うライブラリ。 */
export const libraries = [parser, toString];
