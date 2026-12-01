import type { Nodes } from "mdast";

import { createMarkdownParser } from "../create-markdown";
import { IMAGE_DIRECTIVE, imageSyntax } from "./image-directive";

const parser = createMarkdownParser({ directives: [imageSyntax] });

const idsIn = (node: Nodes): string[] => {
  if (node.type === "leafDirective") {
    const id =
      node.name === IMAGE_DIRECTIVE ? node.attributes?.["id"] : undefined;

    return typeof id === "string" ? [id] : [];
  }

  return "children" in node
    ? node.children.flatMap((child) => idsIn(child))
    : [];
};

/** 本文の文字列から、本文が使っている画像の ID を集める。 */
export const imageIds = (source: string): string[] => [
  ...new Set(idsIn(parser.parse(source).tree)),
];
