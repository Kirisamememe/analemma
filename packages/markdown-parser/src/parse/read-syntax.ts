import type { Root } from "mdast";

import { markdownSyntax } from "../syntax/markdown-syntax";
import { readBlocks } from "./blocks/read-blocks";
import { manuscriptOf } from "./context";
import { collectReferences } from "./inline/references";

/** 原稿を編集と共通の文法で読み、元の位置を持つ mdast にする。 */
export const readSyntax = (original: string): Root => {
  const manuscript = manuscriptOf(original);
  const tree = markdownSyntax.parse(manuscript.source);
  const definitions = collectReferences(tree, manuscript);

  return readBlocks(tree.topNode, { ...manuscript, definitions });
};
