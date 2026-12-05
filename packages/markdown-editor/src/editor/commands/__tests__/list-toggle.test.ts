import { undo } from "@codemirror/commands";
import { EditorState } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { sceneOf, sceneState } from "../../../testing/editor-scene";
import { markdownLanguage } from "../../markdown-language";
import { type ListKind, listToggle } from "../list-toggle";

const toggled = (scene: string, kind: ListKind): string | null => {
  const state = sceneState(scene);
  const spec = listToggle(state, kind);

  return spec === null ? null : sceneOf(state.update(spec).state);
};

const toggledDoc = (doc: string, kind: ListKind): string | null => {
  const state = EditorState.create({
    doc,
    extensions: [markdownLanguage.extension],
    selection: { anchor: doc.length },
  });

  const spec = listToggle(state, kind);

  return spec === null ? null : state.update(spec).state.sliceDoc();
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

describe("種類を変える", () => {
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
      name: "すでにその種類の項目は、そのまま残す",
      scene: "«- a\n\n1. b»",
      kind: "bullet",
      expected: "«- a\n\n- b»",
    },
  ] as const)("$name", ({ scene, kind, expected }) => {
    expect(toggled(scene, kind)).toBe(expected);
  });
});

describe("タスク", () => {
  test("タスクの印も、記号と一緒に外す", () => {
    expect(toggledDoc("- [x] a", "task")).toBe("a");
  });

  test("タスクを、箇条書きと番号付きに変えると、印を取る", () => {
    expect(toggledDoc("- [ ] a", "bullet")).toBe("- a");
    expect(toggledDoc("- [x] a", "ordered")).toBe("1. a");
  });
});

describe("変えない行", () => {
  test("項目の続きの行は、触らない", () => {
    expect(toggled("«- a\n  b»", "ordered")).toBe("«1. a\n  b»");
  });

  test("コードブロックと表の中は、変えない", () => {
    expect(toggled("```\na‸\n```", "bullet")).toBeNull();
    expect(toggled("| a | b |\n| - | - |\n| c‸ | d |", "bullet")).toBeNull();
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
