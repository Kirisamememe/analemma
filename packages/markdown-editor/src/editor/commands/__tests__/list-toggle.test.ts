import { undo } from "@codemirror/commands";
import { describe, expect, test } from "bun:test";

import { sceneOf, sceneState } from "../../../testing/editor-scene";
import { publicTreeOf } from "../../../testing/public-tree";
import { type ListKind, listToggle } from "../list-toggle";

const toggled = (scene: string, kind: ListKind): string | null => {
  const state = sceneState(scene);
  const spec = listToggle(state, kind);

  return spec === null ? null : sceneOf(state.update(spec).state);
};

describe("項目にする", () => {
  test.each([
    { name: "箇条書き", scene: "a‸b", kind: "bullet", expected: "- a‸b" },
    { name: "タスク", scene: "a‸", kind: "task", expected: "- [ ] a‸" },
    {
      name: "番号は、選んだ行に上から振る",
      scene: "«a\n\nb\n\nc»",
      kind: "ordered",
      expected: "1. «a\n\n2. b\n\n3. c»",
    },
    {
      name: "引用の中では、記号の後ろに入れる",
      scene: "> a‸",
      kind: "bullet",
      expected: "> - a‸",
    },
    {
      name: "見出しの行も、項目にする",
      scene: "# a‸",
      kind: "bullet",
      expected: "- # a‸",
    },
    {
      name: "項目でない行にだけ足す",
      scene: "«- a\n\nb»",
      kind: "bullet",
      expected: "«- a\n\n- b»",
    },
  ] as const)("$name", ({ scene, kind, expected }) => {
    expect(toggled(scene, kind)).toBe(expected);
  });
});

describe("記号を外す", () => {
  test.each([
    { name: "箇条書き", scene: "- a‸", kind: "bullet", expected: "a‸" },
    {
      name: "番号付きを、すべて選んで外す",
      scene: "«1. a\n2. b»",
      kind: "ordered",
      expected: "«a\nb»",
    },
    {
      name: "字下げは残す",
      scene: "- a\n  - b‸",
      kind: "bullet",
      expected: "- a\n  b‸",
    },
  ] as const)("$name", ({ scene, kind, expected }) => {
    expect(toggled(scene, kind)).toBe(expected);
  });
});

describe("形式を変える", () => {
  test.each([
    {
      name: "箇条書きを番号付きに",
      scene: "«- a\n- b»",
      kind: "ordered",
      expected: "«1. a\n2. b»",
    },
    {
      name: "番号付きを箇条書きに",
      scene: "1. a‸",
      kind: "bullet",
      expected: "- a‸",
    },
    {
      name: "箇条書きをタスクに",
      scene: "- a‸",
      kind: "task",
      expected: "- [ ] a‸",
    },
    {
      name: "入れ子の項目だけを変える",
      scene: "- a\n  - b‸",
      kind: "ordered",
      expected: "- a\n  1. b‸",
    },
    {
      name: "すでにその形式の項目は、そのまま残す",
      scene: "«- a\n\n1. b»",
      kind: "bullet",
      expected: "«- a\n\n- b»",
    },
  ] as const)("$name", ({ scene, kind, expected }) => {
    expect(toggled(scene, kind)).toBe(expected);
  });
});

describe("タスク", () => {
  test("チェックボックスも、記号と一緒に外す", () => {
    expect(toggled("- [x] a‸", "task")).toBe("a‸");
  });

  test("タスクを箇条書きか番号付きに変えると、チェックボックスを外す", () => {
    expect(toggled("- [ ] a‸", "bullet")).toBe("- a‸");
    expect(toggled("- [x] a‸", "ordered")).toBe("1. a‸");
  });
});

describe("入れ子", () => {
  test.each([
    {
      name: "記号の幅が広がると、子の項目も中身の始まりまで動かす",
      scene: "- a‸\n  - b",
      kind: "ordered",
      expected: "1. a‸\n   - b",
    },
    {
      name: "記号の幅が狭まると、子の項目も中身の始まりまで寄せる",
      scene: "1. a‸\n   - b",
      kind: "bullet",
      expected: "- a‸\n  - b",
    },
    {
      name: "タスクの子の項目も動かす",
      scene: "- [ ] a‸\n  - b",
      kind: "ordered",
      expected: "1. a‸\n   - b",
    },
    {
      name: "続きの行は、項目にせず、中身の始まりに合わせて動かす",
      scene: "«- a\n  b»",
      kind: "ordered",
      expected: "«1. a\n   b»",
    },
    {
      name: "親と子を一緒に変えると、番号を深さごとに振る",
      scene: "«- a\n  - b\n  - c\n- d»",
      kind: "ordered",
      expected: "«1. a\n   1. b\n   2. c\n2. d»",
    },
    {
      name: "孫の項目も、親と子の幅の変わりを足して動かす",
      scene: "«- a\n  - b\n    - c»",
      kind: "ordered",
      expected: "«1. a\n   1. b\n      1. c»",
    },
    {
      name: "字下げの足りない続きの行は、動かさない",
      scene: "- a‸\nb",
      kind: "ordered",
      expected: "1. a‸\nb",
    },
    {
      name: "引用の中でも、記号の後ろで動かす",
      scene: "> - a‸\n>   - b",
      kind: "ordered",
      expected: "> 1. a‸\n>    - b",
    },
  ] as const)("$name", ({ scene, kind, expected }) => {
    expect(toggled(scene, kind)).toBe(expected);
  });

  test.each([
    { scene: "- a‸\n  - b", kind: "ordered" },
    { scene: "10. a‸\n    - b", kind: "bullet" },
  ] as const)(
    "$scene を $kind に変えた後も、公開サイトと同じ解析器が、子を入れ子の項目として読む",
    ({ scene, kind }) => {
      const changed = toggled(scene, kind)?.replace("‸", "") ?? "";

      expect(publicTreeOf(changed)).toMatchObject({
        children: [
          {
            type: "list",
            children: [
              {
                type: "listItem",
                children: [{ type: "paragraph" }, { type: "list" }],
              },
            ],
          },
        ],
      });
    },
  );
});

describe("変えない行", () => {
  test("コードブロックと表の中は、変えない", () => {
    expect(toggled("```\na‸\n```", "bullet")).toBeNull();
    expect(toggled("| a | b |\n| - | - |\n| c‸ | d |", "bullet")).toBeNull();
  });

  test("HTML の中は、変えない", () => {
    expect(toggled("<div>\na‸\n</div>", "bullet")).toBeNull();
    expect(toggled("<!--\na‸\n-->", "bullet")).toBeNull();
    expect(toggled("<?x\na‸\n?>", "bullet")).toBeNull();
  });

  test("段落とコードブロックをまたぐと、段落だけを変える", () => {
    expect(toggled("«a\n\n```\nb\n```»", "bullet")).toBe(
      "- «a\n\n```\nb\n```»",
    );
  });

  test("空白だけの行しか選んでいなければ、何もしない", () => {
    expect(toggled("‸", "bullet")).toBeNull();
  });
});

describe("取り消し", () => {
  test("1回の取り消しで、元の本文に戻る", () => {
    const state = sceneState("«a\n\nb»");
    const spec = listToggle(state, "ordered");

    if (spec === null) {
      throw new Error("変えられません");
    }

    const next = state.update(spec).state;
    let undone = next;

    undo({
      state: next,
      dispatch: (transaction) => {
        undone = transaction.state;
      },
    });

    expect(next.sliceDoc()).toBe("1. a\n\n2. b");
    expect(undone.sliceDoc()).toBe("a\n\nb");
  });
});
