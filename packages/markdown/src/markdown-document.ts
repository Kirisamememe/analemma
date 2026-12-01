import type { Root } from "mdast";

import type { MarkdownIssue } from "./markdown-issue";

/** 解析した本文。 */
export type MarkdownDocument = {
  /** 本文の文字列。 */
  readonly source: string;
  /** 本文の構文木(mdast)。 */
  readonly tree: Root;
  /** 解析で見つけた誤り。 */
  readonly issues: readonly MarkdownIssue[];
};
