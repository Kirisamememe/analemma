import { undo } from "@codemirror/commands";
import { describe, expect, test } from "bun:test";

import { sceneOf, sceneState } from "../../../testing/editor-scene";
import { type HeadingLevel, headingChange } from "../heading-change";

const changed = (scene: string, level: HeadingLevel | null): string | null => {
  const state = sceneState(scene);
  const spec = headingChange(state, level);

  return spec === null ? null : sceneOf(state.update(spec).state);
};

describe("段落を見出しにする", () => {
  test("カーソルを、同じ文字の前に保つ", () => {
    expect(changed("a‸bc", 2)).toBe("## a‸bc");
    expect(changed("‸abc", 2)).toBe("## ‸abc");
  });

  test("選んだ行ごとに見出しにする", () => {
    expect(changed("«a\nb»", 1)).toBe("# «a\n# b»");
  });

  test("引用と箇条書きの中では、記号の後ろに入れる", () => {
    expect(changed("> a‸b", 2)).toBe("> ## a‸b");
    expect(changed("- a‸b", 2)).toBe("- ## a‸b");
    expect(changed("> a\n> «b»", 2)).toBe("> a\n> ## «b»");
  });
});

describe("見出しを変える", () => {
  test.each([
    { name: "レベルを変える", scene: "### x‸", level: 1, expected: "# x‸" },
    {
      name: "末尾の # を残す",
      scene: "## x‸ ##",
      level: 1,
      expected: "# x‸ ##",
    },
    { name: "段落にする", scene: "## x‸", level: null, expected: "x‸" },
    { name: "余分な空白を取る", scene: "##   x‸", level: null, expected: "x‸" },
    {
      name: "段落にするとき、末尾の # も取る",
      scene: "## x‸ ##",
      level: null,
      expected: "x‸",
    },
    {
      name: "Setext を ATX にする",
      scene: "x‸\n---",
      level: 1,
      expected: "# x‸",
    },
    {
      name: "Setext を段落にする",
      scene: "x‸\n===",
      level: null,
      expected: "x‸",
    },
    {
      name: "中身の無い見出しに書く",
      scene: "#‸",
      level: 3,
      expected: "### ‸",
    },
  ])("$name", ({ scene, level, expected }) => {
    expect(changed(scene, level)).toBe(expected);
  });

  test("同じレベルにするときと、段落を段落にするときは、何もしない", () => {
    expect(changed("## x‸", 2)).toBeNull();
    expect(changed("x‸", null)).toBeNull();
  });
});

describe("範囲", () => {
  test("見出しと段落をまたぐと、両方を変える", () => {
    expect(changed("«## a\nb»", 3)).toBe("«### a\n### b»");
  });

  test("選択が次の行の先頭で終わるとき、その行は変えない", () => {
    expect(changed("«a\n»b", 2)).toBe("## «a\n»b");
  });

  test("コードブロック・表・HTML の中は、変えない", () => {
    expect(changed("```\n# a‸\n```", 2)).toBeNull();
    expect(changed("| a | b |\n| - | - |\n| c‸ | d |", 2)).toBeNull();
    expect(changed("<div>\nx‸\n</div>", 2)).toBeNull();
    expect(changed("<?x\na‸\n?>", 2)).toBeNull();
  });

  test("段落とコードブロックをまたぐと、段落だけを変える", () => {
    expect(changed("«a\n\n```\nb\n```»", 2)).toBe("## «a\n\n```\nb\n```»");
  });
});

describe("取り消し", () => {
  test("1回の取り消しで、見出しの変更だけが戻る", () => {
    const typed = sceneState("‸abc");

    const afterTyping = typed.update({
      changes: { from: 3, insert: "d" },
      userEvent: "input.type",
    }).state;

    const spec = headingChange(afterTyping, 2);

    if (spec === null) {
      throw new Error("見出しに変えられません");
    }

    const heading = afterTyping.update(spec).state;
    let undone = heading;

    undo({
      state: heading,
      dispatch: (transaction) => {
        undone = transaction.state;
      },
    });

    expect(heading.sliceDoc()).toBe("## abcd");
    expect(undone.sliceDoc()).toBe("abcd");
  });
});
