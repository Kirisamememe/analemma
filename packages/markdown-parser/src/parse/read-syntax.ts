import type { Nodes, Root } from "mdast";
import { directiveFromMarkdown } from "mdast-util-directive";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { cjkFriendlyExtension } from "micromark-extension-cjk-friendly";
import { gfmStrikethroughCjkFriendly } from "micromark-extension-cjk-friendly-gfm-strikethrough";
import { directive } from "micromark-extension-directive";
import { gfm } from "micromark-extension-gfm";

type Position = NonNullable<Nodes["position"]>;
type Point = Position["start"];

const BOM = "﻿";

const { flow } = directive();
const BLOCK_DIRECTIVES = flow === undefined ? {} : { flow };

const afterBom = (point: Point): Point => ({
  ...point,
  column: point.line === 1 ? point.column + BOM.length : point.column,
  ...(point.offset === undefined ? {} : { offset: point.offset + BOM.length }),
});

const withBom = <Node extends Nodes>(node: Node): Node => ({
  ...node,
  ...(node.position === undefined
    ? {}
    : {
        position: {
          start: afterBom(node.position.start),
          end: afterBom(node.position.end),
        },
      }),
  ...("children" in node
    ? { children: node.children.map((child) => withBom(child)) }
    : {}),
});

/** 本文の文字列を、構文木にする。 */
export const readSyntax = (source: string): Root => {
  const tree = fromMarkdown(source, {
    extensions: [
      gfm({ singleTilde: false }),
      cjkFriendlyExtension(),
      gfmStrikethroughCjkFriendly({ singleTilde: false }),
      BLOCK_DIRECTIVES,
    ],
    mdastExtensions: [gfmFromMarkdown(), directiveFromMarkdown()],
  });

  return source.startsWith(BOM) ? withBom(tree) : tree;
};
