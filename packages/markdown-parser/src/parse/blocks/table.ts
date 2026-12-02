import type { SyntaxNode } from "@lezer/common";
import type { Table, TableRow } from "mdast";

import { tableAlignments, tableCells } from "../../syntax/table";
import type { ParseContext } from "../context";
import { readInline } from "../inline/read-inline";

const readRow = (row: SyntaxNode, context: ParseContext): TableRow => {
  const content = new Map(
    row.getChildren("TableCell").map((node) => [node.from, node]),
  );

  const pipes = row.getChildren("TableDelimiter");
  const cells = tableCells(row, context.text);
  const startsWithPipe = pipes[0]?.from === row.from;

  return {
    type: "tableRow",
    children: cells.map(({ from }, index) => {
      const cell = content.get(from);

      const start =
        index === 0
          ? row.from
          : (pipes[index - Number(!startsWithPipe)]?.from ?? from);

      const end =
        index === cells.length - 1
          ? row.to
          : (pipes[index + Number(startsWithPipe)]?.from ?? row.to);

      return {
        type: "tableCell",
        children: cell === undefined ? [] : readInline(cell, context),
        position: context.position(start, end),
      };
    }),
    position: context.position(row.from, row.to),
  };
};

/** 表の列の寄せ方、見出しの行と中身の行を読む。 */
export const readTable = (node: SyntaxNode, context: ParseContext): Table => {
  const delimiter = node.getChild("TableDelimiter");

  const rows = [
    ...node.getChildren("TableHeader"),
    ...node.getChildren("TableRow"),
  ];

  return {
    type: "table",
    align: tableAlignments(
      delimiter === null ? "" : context.text(delimiter.from, delimiter.to),
    ),
    children: rows.map((row) => readRow(row, context)),
    position: context.position(node.from, node.to),
  };
};
