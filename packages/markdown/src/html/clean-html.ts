import type { Nodes, Root, RootContent } from "hast";
import { raw } from "hast-util-raw";
import { type Schema, defaultSchema, sanitize } from "hast-util-sanitize";
import type { VFile } from "vfile";

import { PLACEHOLDER_INDEX } from "./directive-placeholders";
import { splitRawLines } from "./raw-lines";

/** 許可の一覧を通すのに使うもの。 */
export type CleanContext = {
  /** 本文の文字列。 */
  readonly source: string;
  /** 本文の文字列を持つファイル。 */
  readonly file: VFile;
  /** 許可の一覧。 */
  readonly schema: Schema;
};

/** 許可の一覧を通す前と、通した後の構文木。 */
export type Cleaned = {
  /** 本文の HTML を要素にした、通す前の構文木。 */
  readonly before: Root;
  /** 許可した要素と属性だけを残した構文木。 */
  readonly after: Root;
};

/** id と name の前に付く文字列。 */
export const CLOBBER_PREFIX = defaultSchema.clobberPrefix ?? "";

const rootOf = (node: Nodes): Root =>
  node.type === "root" ? node : { type: "root", children: [node] };

/** 本文の HTML に使う許可の一覧に、placeholder の要素を足す。 */
export const schemaFor = (tag: string): Schema => ({
  ...defaultSchema,
  attributes: { ...defaultSchema.attributes, [tag]: [PLACEHOLDER_INDEX] },
  strip: [...(defaultSchema.strip ?? []), "style"],
  tagNames: [...(defaultSchema.tagNames ?? []), tag],
});

/** 本文の HTML を要素にし、許可した要素と属性だけを残す。 */
export const cleanHtml = (
  children: readonly RootContent[],
  { file, schema, source }: CleanContext,
): Cleaned => {
  const before = rootOf(
    raw({ type: "root", children: splitRawLines(children, source) }, { file }),
  );

  return { before, after: rootOf(sanitize(before, schema)) };
};
