import type {
  BlockContent,
  Blockquote,
  DefinitionContent,
  FootnoteDefinition,
  List,
  Paragraph,
  Root,
} from "mdast";
import type { ContainerDirective, LeafDirective } from "mdast-util-directive";

import type {
  DirectiveDefinition,
  DirectiveFault,
} from "../directives/directive-definition";
import { toDirectiveUse } from "../directives/directive-use";
import { type MarkdownIssue, UNKNOWN_DIRECTIVE } from "../markdown-issue";

type Flow = BlockContent | DefinitionContent;
type Carrier =
  | Blockquote
  | ContainerDirective
  | FootnoteDefinition
  | LeafDirective
  | List;
type Position = NonNullable<Paragraph["position"]>;

/** directive を確かめた後のノードと、見つけた誤り。 */
type Reverted<Node> = {
  /** 置き換えた後のノード。 */
  readonly nodes: readonly Node[];
  /** 見つけた誤り。 */
  readonly issues: readonly MarkdownIssue[];
};

/** directive を確かめるのに使うもの。 */
type Context = {
  /** 本文の文字列。 */
  readonly source: string;
  /** 名前から引ける、directive の定義。 */
  readonly definitions: ReadonlyMap<string, DirectiveDefinition>;
};

/** `revertInvalidDirectives` が受け取るもの。 */
type RevertInput = Context & {
  /** 本文の構文木。 */
  readonly tree: Root;
};

/** directive を確かめた後の構文木と、見つけた誤り。 */
type RevertedTree = {
  /** 使えない directive を、書いた文字に戻した構文木。 */
  readonly tree: Root;
  /** 見つけた誤り。 */
  readonly issues: readonly MarkdownIssue[];
};

const LINE_END = /[\n\r]/v;
const CLOSING_FENCE = /:{3,}[\t ]*$/v;

const isCarrier = (node: Root["children"][number]): node is Carrier =>
  node.type === "blockquote" ||
  node.type === "containerDirective" ||
  node.type === "footnoteDefinition" ||
  node.type === "leafDirective" ||
  node.type === "list";

const literal = (value: string, position: Position): Paragraph => ({
  type: "paragraph",
  children: [{ type: "text", value, position }],
  position,
});

const kept = <Node>(node: Node): Reverted<Node> => ({
  nodes: [node],
  issues: [],
});

const faultsOf = (
  node: LeafDirective,
  { definitions }: Context,
): readonly DirectiveFault[] => {
  const definition = definitions.get(node.name);

  return definition === undefined
    ? [{ code: UNKNOWN_DIRECTIVE, values: { name: node.name } }]
    : (definition.check?.(toDirectiveUse(node)) ?? []);
};

const revertLeaf = (node: LeafDirective, context: Context): Reverted<Flow> => {
  const { position } = node;
  const start = position?.start.offset;
  const end = position?.end.offset;
  const faults = faultsOf(node, context);

  if (
    position === undefined ||
    start === undefined ||
    end === undefined ||
    faults.length === 0
  ) {
    return kept(node);
  }

  return {
    nodes: [literal(context.source.slice(start, end), position)],
    issues: faults.map(({ code, values = {} }) => ({
      code,
      start,
      end,
      values,
    })),
  };
};

const revertContainer = (
  node: ContainerDirective,
  context: Context,
): Reverted<Flow> => {
  const { position } = node;
  const start = position?.start.offset;
  const end = position?.end.offset;

  if (position === undefined || start === undefined || end === undefined) {
    return kept(node);
  }

  const whole = context.source.slice(start, end);
  const lineEnd = whole.search(LINE_END);
  const openingLength = lineEnd === -1 ? whole.length : lineEnd;
  const openingEnd = start + openingLength;

  const body = node.children.filter(
    (child) =>
      !(child.type === "paragraph" && child.data?.directiveLabel === true),
  );

  const bodyEnd = body.at(-1)?.position?.end.offset ?? openingEnd;

  const closing =
    CLOSING_FENCE.exec(context.source.slice(bodyEnd, end))?.[0] ?? "";

  const inner = revertInFlow(body, context);

  const opening = literal(whole.slice(0, openingLength), {
    start: position.start,
    end: {
      line: position.start.line,
      column: position.start.column + openingLength,
      offset: openingEnd,
    },
  });

  const closingNodes =
    closing === ""
      ? []
      : [
          literal(closing, {
            start: {
              line: position.end.line,
              column: position.end.column - closing.length,
              offset: end - closing.length,
            },
            end: position.end,
          }),
        ];

  return {
    nodes: [opening, ...inner.nodes, ...closingNodes],
    issues: [
      {
        code: UNKNOWN_DIRECTIVE,
        start,
        end: openingEnd,
        values: { name: node.name },
      },
      ...inner.issues,
    ],
  };
};

const revertInList = (node: List, context: Context): Reverted<Flow> => {
  const items = node.children.map((item) => ({
    item,
    inner: revertInFlow(item.children, context),
  }));

  return {
    nodes: [
      {
        ...node,
        children: items.map(({ inner, item }) => ({
          ...item,
          children: [...inner.nodes],
        })),
      },
    ],
    issues: items.flatMap(({ inner }) => inner.issues),
  };
};

const revertInCarrier = (node: Carrier, context: Context): Reverted<Flow> => {
  if (node.type === "leafDirective") {
    return revertLeaf(node, context);
  }

  if (node.type === "containerDirective") {
    return revertContainer(node, context);
  }

  if (node.type === "list") {
    return revertInList(node, context);
  }

  const inner = revertInFlow(node.children, context);

  return {
    nodes: [{ ...node, children: [...inner.nodes] }],
    issues: inner.issues,
  };
};

const revertInFlow = (
  nodes: readonly Flow[],
  context: Context,
): Reverted<Flow> => {
  const reverted = nodes.map((node) =>
    isCarrier(node) ? revertInCarrier(node, context) : kept(node),
  );

  return {
    nodes: reverted.flatMap((each) => each.nodes),
    issues: reverted.flatMap((each) => each.issues),
  };
};

/** 定義に無い directive と、書き方を誤った directive を、書いた文字に戻す。 */
export const revertInvalidDirectives = ({
  tree,
  ...context
}: RevertInput): RevertedTree => {
  const reverted = tree.children.map(
    (node): Reverted<Root["children"][number]> =>
      isCarrier(node) ? revertInCarrier(node, context) : kept(node),
  );

  return {
    tree: { ...tree, children: reverted.flatMap((each) => each.nodes) },
    issues: reverted.flatMap((each) => each.issues),
  };
};
