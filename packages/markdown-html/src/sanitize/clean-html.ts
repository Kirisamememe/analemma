import type { Nodes, Root, RootContent } from "hast";
import { raw } from "hast-util-raw";
import { type Schema, defaultSchema, sanitize } from "hast-util-sanitize";

import { PLACEHOLDER_INDEX } from "../directives/directive-placeholders";

/** id と name の前に付く文字列。 */
export const CLOBBER_PREFIX = defaultSchema.clobberPrefix ?? "";

/** 構文木を、1つの根を持つ形にする。 */
export const rootOf = (node: Nodes): Root =>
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
  schema: Schema,
): Root =>
  rootOf(sanitize(raw({ type: "root", children: [...children] }), schema));
