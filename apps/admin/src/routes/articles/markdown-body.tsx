import type { Element, Root } from "hast";
import { toJsxRuntime } from "hast-util-to-jsx-runtime";
import { isValidElement, type ReactNode } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";

import { imageDirective } from "@analemma/directives";
import { createMarkdown } from "@analemma/markdown-html";

import { openLinksInNewTab } from "./logic/open-links-in-new-tab";

import type { ArticleBody } from "@/features/articles/preview/logic/article-body";
import { ArticlePreviewBody } from "@/features/articles/ui/preview/article-preview-body";

const wrap = ({ children }: Root): Element => ({
  type: "element",
  tagName: "div",
  properties: { className: ["markdown"] }, // 本文の CSS が当たる class
  children: children.flatMap((child) =>
    child.type === "doctype" ? [] : [openLinksInNewTab(child)],
  ),
});

/** 公開サイトと同じ変換で、許可した要素だけにした記事の本文。 */
export const MarkdownBody = ({
  source,
  images,
  missing,
  footnotes,
}: ArticleBody): ReactNode => {
  const markdown = createMarkdown({
    directives: [imageDirective({ images, missing })],
    footnotes,
  });

  const { tree } = markdown.render(markdown.parse(source));
  const body: unknown = toJsxRuntime(wrap(tree), { Fragment, jsx, jsxs });

  return (
    <ArticlePreviewBody>{isValidElement(body) && body}</ArticlePreviewBody>
  );
};
