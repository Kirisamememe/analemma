import type { Element, Root } from "hast";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { isValidElement, type ReactNode } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";

import type { RenderedMarkdown } from "@analemma/markdown-html";

import { openLinksInNewTab } from "./open-links-in-new-tab";

/** 構文木から描く本文に渡す値。 */
type Props = {
  /** `@analemma/markdown-html` が作った、HTML の構文木。 */
  tree: RenderedMarkdown["tree"];
};

const wrap = ({ children }: Root): Element => ({
  type: "element",
  tagName: "div",
  properties: { className: ["markdown"] }, // 本文の CSS が当たる class
  children: children.flatMap((child) =>
    child.type === "doctype" ? [] : [openLinksInNewTab(child)],
  ),
});

/** HTML の構文木にした本文を、本文の CSS を当てて、1つの記事として描く。 */
export const MarkdownArticle = ({ tree }: Props): ReactNode => {
  const body: unknown = toJsxRuntime(wrap(tree), { Fragment, jsx, jsxs });

  return <article>{isValidElement(body) && body}</article>;
};
