import type { SyntaxNode } from "@lezer/common";

import { QUOTE_BLOCK } from "@analemma/markdown-parser/syntax";

import { figureLooks } from "../figures/figure-looks";
import { tableLooks } from "../tables/table-looks";
import type { Look } from "./look";
import {
  hidden,
  lineSpan,
  lineStarts,
  type Planning,
  type Span,
  withSpace,
} from "./planning";

/** コードブロックの行の位置。 */
type CodeLines = {
  /** 最初の行の初めの位置。 */
  readonly first: number;
  /** 最後の行の初めの位置。 */
  readonly last: number;
  /** フェンスの行の初めの位置。 */
  readonly fences: readonly number[];
  /** フェンスの記号を隠しているか。 */
  readonly quiet: boolean;
};

const HEADING = /^(?<form>ATX|Setext)Heading(?<level>[1-6])$/v;
const CHECKED = /x/iv;

const headingText = (node: SyntaxNode, planning: Planning): Span => {
  const underline =
    HEADING.exec(node.name)?.groups?.["form"] === "Setext"
      ? node.getChildren("HeaderMark").at(-1)
      : undefined;

  return {
    from: node.from,
    to:
      underline === undefined
        ? node.from
        : Math.max(
            node.from,
            planning.state.doc.lineAt(underline.from).from - 1,
          ),
  };
};

const headingLooks = (node: SyntaxNode, planning: Planning): Look[] => {
  const level = HEADING.exec(node.name)?.groups?.["level"] ?? "";

  return [
    ...lineStarts(planning, headingText(node, planning)).map((from): Look => ({
      kind: "line",
      from,
      name: `mde-heading mde-heading-${level}`,
    })),
    ...(planning.touches(lineSpan(planning, node))
      ? []
      : hidden(
          node
            .getChildren("HeaderMark")
            .map((mark) => withSpace(planning, mark)),
        )),
  ];
};

const listMarkLooks = (node: SyntaxNode, planning: Planning): Look[] => {
  const item = node.parent;

  if (item?.parent?.name !== "BulletList" || planning.touches(node)) {
    return [];
  }

  return item.getChild("Task") === null
    ? [
        {
          kind: "widget",
          from: node.from,
          to: node.to,
          widget: { type: "bullet" },
        },
      ]
    : hidden([withSpace(planning, node)]);
};

const taskMarkerLooks = (node: SyntaxNode, planning: Planning): Look[] =>
  planning.touches(node)
    ? []
    : [
        {
          kind: "widget",
          from: node.from,
          to: node.to,
          widget: {
            type: "task",
            checked: CHECKED.test(planning.state.sliceDoc(node.from, node.to)),
          },
        },
      ];

const codeLineName = (from: number, lines: CodeLines): string =>
  [
    "mde-codeblock",
    ...(lines.fences.includes(from) ? ["mde-fence"] : []),
    ...(lines.fences.includes(from) && lines.quiet ? ["mde-fence-quiet"] : []),
    ...(from === lines.first ? ["mde-codeblock-first"] : []),
    ...(from === lines.last ? ["mde-codeblock-last"] : []),
  ].join(" ");

const fenceMarks = (node: SyntaxNode): SyntaxNode[] => {
  const opening = node.firstChild;
  const closing = node.lastChild;

  if (opening?.name !== "CodeMark") {
    return [];
  }

  return closing?.name === "CodeMark" && closing.from > opening.from
    ? [opening, closing]
    : [opening];
};

const codeLooks = (node: SyntaxNode, planning: Planning): Look[] => {
  const { doc } = planning.state;
  const first = doc.lineAt(node.from).from;
  const last = doc.lineAt(node.to).from;
  const marks = fenceMarks(node);
  const closing = marks[1];
  const closed = closing !== undefined && last > first && closing.from >= last;
  const quiet = !planning.touches(lineSpan(planning, node));

  const lines: CodeLines = {
    first,
    last,
    fences:
      node.name === "FencedCode" ? [first, ...(closed ? [last] : [])] : [],
    quiet,
  };

  return [
    ...lineStarts(planning, node).map((from): Look => ({
      kind: "line",
      from,
      name: codeLineName(from, lines),
    })),
    ...(quiet ? hidden(marks) : []),
  ];
};

const ruleLooks = (node: SyntaxNode, planning: Planning): Look[] =>
  planning.touches(lineSpan(planning, node))
    ? []
    : [
        {
          kind: "widget",
          from: node.from,
          to: node.to,
          widget: { type: "rule" },
        },
      ];

const quoteMarkLooks = (node: SyntaxNode, planning: Planning): Look[] =>
  planning.touches(lineSpan(planning, node))
    ? []
    : hidden([withSpace(planning, node)]);

const BLOCKS: Readonly<
  Record<string, (node: SyntaxNode, planning: Planning) => Look[]>
> = {
  [QUOTE_BLOCK]: (node, planning) =>
    lineStarts(planning, node).map((from) => ({
      kind: "line",
      from,
      name: "mde-quote",
    })),
  QuoteMark: quoteMarkLooks,
  ListMark: listMarkLooks,
  TaskMarker: taskMarkerLooks,
  FencedCode: codeLooks,
  CodeBlock: codeLooks,
  HorizontalRule: ruleLooks,
  Table: tableLooks,
  LeafDirective: figureLooks,
  Paragraph: figureLooks,
};

/** ブロックのノードから、見た目を作る。 */
export const blockLooks = (node: SyntaxNode, planning: Planning): Look[] =>
  HEADING.test(node.name)
    ? headingLooks(node, planning)
    : (BLOCKS[node.name]?.(node, planning) ?? []);
