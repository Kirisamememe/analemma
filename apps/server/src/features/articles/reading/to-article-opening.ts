import { ARTICLE_OPENING_MAX_LENGTH } from "@analemma/contract";

import {
  type MarkdownNode,
  parseMarkdown,
} from "@/platform/markdown/parse-markdown";

const SKIPPED_NODES = new Set([
  "image",
  "imageReference",
  "leafDirective",
  "containerDirective",
  "textDirective",
  "html",
  "thematicBreak",
  "definition",
  "footnoteDefinition",
  "footnoteReference",
]);

const INLINE_CONTAINERS = new Set([
  "paragraph",
  "heading",
  "tableCell",
  "strong",
  "emphasis",
  "delete",
  "link",
  "linkReference",
]);

const readNode = (node: MarkdownNode): string => {
  if (SKIPPED_NODES.has(node.type)) return "";

  if (node.type === "break") return " ";

  if (
    node.type === "text" ||
    node.type === "inlineCode" ||
    node.type === "code"
  ) {
    return node.value ?? "";
  }

  if (node.children === undefined) return "";

  if (INLINE_CONTAINERS.has(node.type)) {
    return node.children.map((child) => readNode(child)).join("");
  }

  return node.children
    .map((child) => readNode(child))
    .filter((text) => text !== "")
    .join(" ");
};

const truncate = (text: string, max: number): string => {
  if (text.length <= max) return text;

  let result = "";

  for (const char of text) {
    if (result.length + char.length > max) break;

    result += char;
  }

  return result.trimEnd();
};

/** 記事の本文から下書き一覧用の書き出しを作る。 */
export const toArticleOpening = (body: string): string => {
  if (body.trim() === "") return "";

  const plain = readNode(parseMarkdown(body)).replaceAll(/\s+/gv, " ").trim();

  return truncate(plain, ARTICLE_OPENING_MAX_LENGTH);
};
