import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { markdownLanguage } from "../../../editor/markdown-language";
import { collectDefinitions } from "../../looks/definitions";
import { planInlineLooks } from "../../looks/plan-looks";
import { cellRuns } from "../table-runs";
import { readTable } from "../table-shape";

const runsOfBody = (source: string): string[][] => {
  const state = EditorState.create({
    doc: source,
    extensions: [markdownLanguage.extension],
  });

  const looks = planInlineLooks(state, collectDefinitions(state));

  return (readTable(source)?.rows[0]?.cells ?? []).map((cell) =>
    cellRuns({ source, cell, looks }).map(
      (run) => `${run.names.join("+")}:${run.text}`,
    ),
  );
};

describe("セルの中身", () => {
  test("記号を除き、見た目の付いた文字と、付いていない文字に分けること", () => {
    expect(
      runsOfBody("| a | b |\n| - | - |\n| 前**太字**後 | `code` と *斜体* |"),
    ).toEqual([
      [":前", "mde-strong:太字", ":後"],
      ["mde-code:code", ": と ", "mde-emphasis:斜体"],
    ]);
  });

  test("入れ子の記法は、外と内の見た目を、両方付けること", () => {
    expect(runsOfBody("| a |\n| - |\n| ***両方*** |")).toEqual([
      ["mde-emphasis+mde-strong:両方"],
    ]);
  });

  test("リンクは、文字だけを残すこと", () => {
    expect(runsOfBody("| a |\n| - |\n| [文字](https://example.com) |")).toEqual(
      [["mde-link:文字"]],
    );
  });

  test("エスケープした `|` を、`|` として出すこと", () => {
    expect(runsOfBody("| a |\n| - |\n| x \\| y |")).toEqual([[":x | y"]]);
  });

  test("中身の無いセルは、何も出さないこと", () => {
    expect(runsOfBody("| a | b |\n| - | - |\n|  | x |")).toEqual([[], [":x"]]);
  });
});
