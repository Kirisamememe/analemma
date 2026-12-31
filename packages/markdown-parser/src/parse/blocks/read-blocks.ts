import type { SyntaxNode } from "@lezer/common";
import type {
  BlockContent,
  DefinitionContent,
  List,
  ListItem,
  Root,
} from "mdast";

import { QUOTE_BLOCK } from "../../syntax/blocks/block-quote";
import { contentLineStart } from "../../syntax/blocks/container-indent";
import { footnoteLabel } from "../../syntax/inline/references";
import type { ParseContext } from "../context";
import { readDefinition } from "../inline/link-values";
import { readInline } from "../inline/read-inline";
import { readDirective, readHeading, readTask } from "./paragraphs";
import { readTable } from "./table";
import { readCode, readHtml } from "./verbatim";

type Flow = BlockContent | DefinitionContent;
const MARKS = new Set(["ListMark", "FootnoteLabel", "QuoteMark"]);

const HTML = new Set([
  "HTMLBlock",
  "CommentBlock",
  "ProcessingInstructionBlock",
]);

const childrenOf = (parent: SyntaxNode): SyntaxNode[] => {
  const children: SyntaxNode[] = [];

  for (let node = parent.firstChild; node !== null; node = node.nextSibling) {
    if (!MARKS.has(node.name)) {
      children.push(node);
    }
  }

  return children;
};

const spread = (nodes: readonly SyntaxNode[], context: ParseContext): boolean =>
  nodes.some((node, index) => {
    const previous = nodes[index - 1];
    return (
      previous !== undefined &&
      /\n[^\n]*\n/v.test(context.text(previous.to, node.from))
    );
  });

const readItem = (item: SyntaxNode, context: ParseContext): ListItem => {
  const blocks = childrenOf(item);
  const first = blocks[0];
  const task = first?.name === "Task" ? first.getChild("TaskMarker") : null;
  const mark = item.getChild("ListMark");

  return {
    type: "listItem",
    spread: spread(blocks, context),
    checked:
      task === null
        ? null
        : context.text(task.from + 1, task.to - 1).toLowerCase() === "x",
    children: blocks.map((block, index) =>
      block.name === "Task"
        ? readTask(block, { ...context, first: index === 0 })
        : readBlock(block, context),
    ),
    position: context.position(mark?.from ?? item.from, item.to),
  };
};

const readList = (node: SyntaxNode, context: ParseContext): List => {
  const items = node.getChildren("ListItem");
  const mark = items[0]?.getChild("ListMark") ?? null;
  const ordered = node.name === "OrderedList";

  return {
    type: "list",
    ordered,
    start:
      ordered && mark !== null
        ? Number(context.text(mark.from, mark.to - 1))
        : null,
    spread: spread(items, context),
    children: items.map((item) => readItem(item, context)),
    position: context.position(mark?.from ?? node.from, node.to),
  };
};

const readBlock = (node: SyntaxNode, context: ParseContext): Flow => {
  const position = context.position(node.from, node.to);

  if (node.name.includes("Heading")) {
    return readHeading(node, context);
  }

  if (HTML.has(node.name)) {
    return readHtml(node, context);
  }

  switch (node.name) {
    case "Paragraph":
      return {
        type: "paragraph",
        children: readInline(node, context),
        position,
      };
    case QUOTE_BLOCK:
      return {
        type: "blockquote",
        children: readChildren(node, context),
        position,
      };
    case "BulletList":
    case "OrderedList":
      return readList(node, context);
    case "HorizontalRule":
      return { type: "thematicBreak", position };
    case "FencedCode":
      return readCode(node, context);
    case "Table":
      return readTable(node, context);
    case "LinkReference":
      return readDefinition(node, context);
    case "LeafDirective":
    case "DirectiveFence":
      return readDirective(node, context);
    case "FootnoteDefinition": {
      const label = node.getChild("FootnoteLabel") ?? node;
      return {
        type: "footnoteDefinition",
        ...footnoteLabel(label, context.text),
        children: readChildren(node, context),
        position,
      };
    }
    default:
      throw new Error(`Unknown Markdown block: ${node.name}`);
  }
};

const readChildren = (node: SyntaxNode, context: ParseContext): Flow[] =>
  childrenOf(node).map((child) => readBlock(child, context));

/** Markdown のブロックを、元の本文での位置を持つ mdast にする。 */
export const readBlocks = (root: SyntaxNode, context: ParseContext): Root => ({
  type: "root",
  children: readChildren(root, context),
  position: context.position(contentLineStart(root.from, context), root.to),
});
