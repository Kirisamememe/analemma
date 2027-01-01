import { undo } from "@codemirror/commands";
import type { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { sceneOf, sceneState } from "../../../testing/editor-scene";
import { formatToggle, type InlineFormat } from "../format-toggle";

const toggled = (scene: string, format: InlineFormat): string | null => {
  const state = sceneState(scene);
  const spec = formatToggle(state, format);

  return spec === null ? null : sceneOf(state.update(spec).state);
};

describe("書式で囲む", () => {
  test.each([
    { format: "strong", expected: "**«ab»**" },
    { format: "emphasis", expected: "*«ab»*" },
    { format: "strikethrough", expected: "~~«ab»~~" },
    { format: "code", expected: "`«ab»`" },
  ] as const)(
    "$format で囲んだ後も、元の文字を選んだままにする",
    ({ format, expected }) => {
      expect(toggled("«ab»", format)).toBe(expected);
    },
  );

  test("両端の空白は、囲まない", () => {
    expect(toggled("« ab »", "strong")).toBe(" **«ab»** ");
  });

  test("選択が空なら、記号の間にカーソルを置く", () => {
    expect(toggled("a‸b", "strong")).toBe("a**‸**b");
    expect(toggled("a« »b", "emphasis")).toBe("a*‸* b");
  });

  test("表のセルの中でも囲める", () => {
    expect(toggled("| «a» | b |\n| - | - |\n| c | d |", "strong")).toBe(
      "| **«a»** | b |\n| - | - |\n| c | d |",
    );
  });
});

describe("書式の記号を外す", () => {
  test.each([
    {
      name: "中身を選んでいる",
      scene: "**«ab»**",
      format: "strong",
      expected: "«ab»",
    },
    {
      name: "記号ごと選んでいる",
      scene: "«**ab**»",
      format: "strong",
      expected: "«ab»",
    },
    {
      name: "カーソルだけ",
      scene: "**a‸b**",
      format: "strong",
      expected: "a‸b",
    },
    {
      name: "アンダースコアの斜体",
      scene: "_a‸b_",
      format: "emphasis",
      expected: "a‸b",
    },
    {
      name: "取り消し線",
      scene: "~~a‸b~~",
      format: "strikethrough",
      expected: "a‸b",
    },
    {
      name: "インラインコード",
      scene: "`a‸b`",
      format: "code",
      expected: "a‸b",
    },
    {
      name: "重なった斜体は残す",
      scene: "***a‸b***",
      format: "strong",
      expected: "*a‸b*",
    },
  ] as const)("$name", ({ scene, format, expected }) => {
    expect(toggled(scene, format)).toBe(expected);
  });

  test("記号の外にあるカーソルでは、外さず囲む", () => {
    expect(toggled("‸**ab**", "strong")).toBe("**‸****ab**");
  });
});

describe("変えない", () => {
  test("コードブロックの中", () => {
    expect(toggled("```\n«a»\n```", "strong")).toBeNull();
    expect(toggled("```\na‸\n```", "code")).toBeNull();
  });

  test("HTML の中", () => {
    expect(toggled("<div>\n«a»\n</div>", "strong")).toBeNull();
    expect(toggled("<!--\n«a»\n-->", "strong")).toBeNull();
    expect(toggled("<?x\n«a»\n?>", "code")).toBeNull();
  });

  test("インラインコードの中では、インラインコードを外す以外は何もしない", () => {
    expect(toggled("`«ab»`", "strong")).toBeNull();
    expect(toggled("`«ab»`", "code")).toBe("«ab»");
  });

  test("段落をまたぐ選択", () => {
    expect(toggled("«a\n\nb»", "strong")).toBeNull();
  });
});

describe("インラインコード", () => {
  test("中のバッククォートより長い記号で囲む", () => {
    expect(toggled("«a`b»", "code")).toBe("``«a`b»``");
  });

  test("バッククォートで始まる文字は、内側に空白を入れる", () => {
    expect(toggled("«`a»", "code")).toBe("`` «`a» ``");
  });
});

describe("取り消し", () => {
  test("1回の取り消しで、囲む前に戻る", () => {
    const typed = sceneState("‸ab");

    const afterTyping: EditorState = typed.update({
      changes: { from: 2, insert: "c" },
      userEvent: "input.type",
    }).state;

    const selected = afterTyping.update({
      selection: { anchor: 0, head: 3 },
    }).state;

    const spec = formatToggle(selected, "strong");

    if (spec === null) {
      throw new Error("囲めません");
    }

    const wrapped = selected.update(spec).state;
    let undone = wrapped;

    undo({
      state: wrapped,
      dispatch: (transaction) => {
        undone = transaction.state;
      },
    });

    expect(wrapped.sliceDoc()).toBe("**abc**");
    expect(undone.sliceDoc()).toBe("abc");
  });
});
