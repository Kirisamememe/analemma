import { describe, expect, test } from "bun:test";

import type { FormatCommands } from "../body-editor";
import {
  type DirectTool,
  FORMAT_TOOL_GROUPS,
  HEADING_CHOICES,
  applyFormatTool,
  applyHeadingChoice,
  headingChoiceValue,
  isDialogTool,
} from "../format-tools";

/** 呼ばれた操作を、名前と引数で書き留める作り物のエディタ。 */
const recordCommands = () => {
  const calls: unknown[][] = [];

  const record =
    (name: string) =>
    (...args: unknown[]): void => {
      calls.push([name, ...args]);
    };

  const editor: FormatCommands = {
    toggleFormat: record("toggleFormat"),
    toggleQuote: record("toggleQuote"),
    toggleList: record("toggleList"),
    setHeading: record("setHeading"),
    insertBlock: record("insertBlock"),
    insertLink: record("insertLink"),
    undo: record("undo"),
    redo: record("redo"),
  };

  return { editor, calls };
};

const callsOf = (tool: DirectTool): unknown[][] => {
  const { editor, calls } = recordCommands();
  applyFormatTool(editor, tool);

  return calls;
};

describe("applyFormatTool", () => {
  test("取り消しとやり直しは、本文の変更を取り消し、やり直す", () => {
    expect(callsOf("undo")).toEqual([["undo"]]);
    expect(callsOf("redo")).toEqual([["redo"]]);
  });

  test("太字・斜体・取り消し線・インラインコードは、選んだ範囲を行内の書式で囲むか外す", () => {
    expect(callsOf("strong")).toEqual([["toggleFormat", "strong"]]);
    expect(callsOf("emphasis")).toEqual([["toggleFormat", "emphasis"]]);
    expect(callsOf("strikethrough")).toEqual([
      ["toggleFormat", "strikethrough"],
    ]);
    expect(callsOf("code")).toEqual([["toggleFormat", "code"]]);
  });

  test("引用と3種類の箇条書きは、選んだ行をその形にするか外す", () => {
    expect(callsOf("quote")).toEqual([["toggleQuote"]]);
    expect(callsOf("bullet")).toEqual([["toggleList", "bullet"]]);
    expect(callsOf("ordered")).toEqual([["toggleList", "ordered"]]);
    expect(callsOf("task")).toEqual([["toggleList", "task"]]);
  });

  test("表は2列の空の表を、コードブロックは空のコードブロックを、区切り線は区切り線を、カーソルの隣のブロックとして差し込む", () => {
    expect(callsOf("table")).toEqual([
      ["insertBlock", "|  |  |\n| --- | --- |\n|  |  |"],
    ]);
    expect(callsOf("fence")).toEqual([["insertBlock", "```\n\n```"]]);
    expect(callsOf("line")).toEqual([["insertBlock", "---"]]);
  });
});

describe("applyHeadingChoice", () => {
  test("段落と6段の見出しから選んだものに、選んだ行を変える", () => {
    const { editor, calls } = recordCommands();

    for (const choice of HEADING_CHOICES) {
      applyHeadingChoice(editor, headingChoiceValue(choice));
    }

    expect(calls).toEqual([
      ["setHeading", null],
      ["setHeading", 1],
      ["setHeading", 2],
      ["setHeading", 3],
      ["setHeading", 4],
      ["setHeading", 5],
      ["setHeading", 6],
    ]);
  });

  test("選択肢に無い値では、本文を変えない", () => {
    const { editor, calls } = recordCommands();

    applyHeadingChoice(editor, "7");

    expect(calls).toEqual([]);
  });
});

describe("FORMAT_TOOL_GROUPS", () => {
  test("リンクと画像だけが、本文を変える前に Dialog を開く", () => {
    const tools = FORMAT_TOOL_GROUPS.flat();

    expect(tools.filter((tool) => isDialogTool(tool))).toEqual([
      "link",
      "image",
    ]);
  });
});
