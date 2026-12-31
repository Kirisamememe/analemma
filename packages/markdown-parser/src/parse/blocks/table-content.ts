import type { SyntaxNode } from "@lezer/common";
import type { Table } from "mdast";

import type { Definitions } from "../../syntax/inline/references";
import { manuscriptOf } from "../context";
import { readTable } from "./table";

/** 表のセルを読むための、表のソースと文書全体の定義。 */
type TableSource = {
  /** 表の Markdown のソース。 */
  readonly source: string;
  /** 本文にあるリンクと脚注の定義。 */
  readonly names: Definitions;
};

/** 表の構文木を、本文と同じ規則でセルの中身に変換する。 */
export const tableContent = (
  node: SyntaxNode,
  { source, names }: TableSource,
): Table => readTable(node, { ...manuscriptOf(source), definitions: names });
