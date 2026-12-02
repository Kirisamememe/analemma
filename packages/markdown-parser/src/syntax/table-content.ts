import type { SyntaxNode } from "@lezer/common";
import type { Table } from "mdast";

import { readTable } from "../parse/blocks/table";
import { manuscriptOf } from "../parse/context";
import type { Definitions } from "../parse/inline/references";

/** 表のセルを読むための、表の原文と文書全体の定義。 */
type TableSource = {
  /** 表の原文。 */
  readonly source: string;
  /** 表の外からも引ける定義。 */
  readonly names: Definitions;
};

/** 表の構文木を、本文と同じ規則でセルの中身に変換する。 */
export const tableContent = (
  node: SyntaxNode,
  { source, names }: TableSource,
): Table => readTable(node, { ...manuscriptOf(source), definitions: names });
