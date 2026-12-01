import type {
  Element,
  ElementContent,
  Properties,
  Root,
  RootContent,
} from "hast";
import { toHast } from "mdast-util-to-hast";
import { VFile } from "vfile";

import type { DirectiveDefinition } from "../directives/directive-definition";
import { toDirectiveUse } from "../directives/directive-use";
import type { MarkdownDocument } from "../markdown-document";
import type { MarkdownIssue } from "../markdown-issue";
import {
  CLOBBER_PREFIX,
  type CleanContext,
  cleanHtml,
  schemaFor,
} from "./clean-html";
import {
  type DirectiveSlot,
  createSlotHandler,
  slotIndexOf,
  slotTagFor,
} from "./directive-slots";
import { findDisallowedHtml } from "./disallowed-html";

/** 脚注に付ける文言。 */
export type FootnoteLabels = {
  /** 脚注の節の見出し。 */
  readonly heading?: string;
  /** 本文へ戻るリンクの、読み上げ用の名前を作る関数。 */
  readonly back?: (footnote: number, reference: number) => string;
};

/** HTML の構文木にした本文。 */
export type RenderedMarkdown = {
  /** HTML の構文木(hast)。 */
  readonly tree: Root;
  /** 解析と変換で見つけた誤り。 */
  readonly issues: readonly MarkdownIssue[];
};

/** `renderDocument` が受け取るもの。 */
export type RenderInput = {
  /** 解析した本文。 */
  readonly document: MarkdownDocument;
  /** 名前から引ける、directive の定義。 */
  readonly definitions: ReadonlyMap<string, DirectiveDefinition>;
  /** 脚注に付ける文言。 */
  readonly footnotes: FootnoteLabels;
};

/** 場所取りの要素を、directive を描いた結果に置き換えるのに使うもの。 */
type FillContext = CleanContext & {
  /** 名前から引ける、directive の定義。 */
  readonly definitions: ReadonlyMap<string, DirectiveDefinition>;
  /** 場所取りの要素の名前。 */
  readonly slotTag: string;
  /** 場所取りの要素に置き換えた directive。 */
  readonly slots: readonly DirectiveSlot[];
};

/** 置き換えた後のノードと、見つけた誤り。 */
type Filled = {
  /** 置き換えた後のノード。 */
  readonly nodes: readonly ElementContent[];
  /** 見つけた誤り。 */
  readonly issues: readonly MarkdownIssue[];
};

const NOTHING: Filled = { nodes: [], issues: [] };

const linkFootnote = ({ properties, tagName }: Element): Properties => {
  const { href } = properties;

  const isFootnoteLink =
    tagName === "a" &&
    ("dataFootnoteRef" in properties || "dataFootnoteBackref" in properties);

  return isFootnoteLink && typeof href === "string" && href.startsWith("#")
    ? { ...properties, href: `#${CLOBBER_PREFIX}${href.slice(1)}` }
    : properties;
};

const fillSlot = (
  slot: DirectiveSlot | undefined,
  context: FillContext,
): Filled => {
  const render =
    slot === undefined
      ? undefined
      : context.definitions.get(slot.node.name)?.render;

  if (slot === undefined || render === undefined) {
    return NOTHING;
  }

  const inner = fillChildren(slot.children, context);

  const outcome = render({
    ...toDirectiveUse(slot.node),
    children: inner.nodes,
  });

  if ("nodes" in outcome) {
    return { nodes: outcome.nodes, issues: inner.issues };
  }

  return {
    nodes: [],
    issues: [
      ...inner.issues,
      {
        code: outcome.fault.code,
        start: slot.node.position?.start.offset ?? 0,
        end: slot.node.position?.end.offset ?? 0,
        values: outcome.fault.values ?? {},
      },
    ],
  };
};

const fillNode = (node: RootContent, context: FillContext): Filled => {
  if (node.type === "text") {
    return { nodes: [node], issues: [] };
  }

  if (node.type !== "element") {
    return NOTHING;
  }

  const index = slotIndexOf(node, context.slotTag);

  if (index !== undefined) {
    return fillSlot(context.slots[index], context);
  }

  const inner = node.children.map((child) => fillNode(child, context));

  return {
    nodes: [
      {
        ...node,
        properties: linkFootnote(node),
        children: inner.flatMap((each) => each.nodes),
      },
    ],
    issues: inner.flatMap((each) => each.issues),
  };
};

const fillChildren = (
  children: readonly RootContent[],
  context: FillContext,
): Filled => {
  const cleaned = cleanHtml(children, context);

  const filled = cleaned.after.children.map((child) =>
    fillNode(child, context),
  );

  return {
    nodes: filled.flatMap((each) => each.nodes),
    issues: [
      ...findDisallowedHtml(cleaned),
      ...filled.flatMap((each) => each.issues),
    ],
  };
};

/** 解析した本文を、許可した HTML だけを残した、HTML の構文木にする。 */
export const renderDocument = ({
  definitions,
  document,
  footnotes,
}: RenderInput): RenderedMarkdown => {
  const slotTag = slotTagFor(document.source);
  const slots: DirectiveSlot[] = [];
  const { back } = footnotes;

  const hast = toHast(document.tree, {
    allowDangerousHtml: true,
    clobberPrefix: "",
    footnoteBackLabel:
      back === undefined
        ? undefined
        : (footnote, reference) => back(footnote + 1, reference),
    footnoteLabel: footnotes.heading,
    handlers: { leafDirective: createSlotHandler(slotTag, slots) },
  });

  const { issues, nodes } = fillChildren(
    hast.type === "root" ? hast.children : [],
    {
      definitions,
      file: new VFile({ value: document.source }),
      schema: schemaFor(slotTag),
      slotTag,
      slots,
    },
  );

  return {
    tree: { type: "root", children: [...nodes] },
    issues: [...document.issues, ...issues].toSorted(
      (first, second) => first.start - second.start,
    ),
  };
};
