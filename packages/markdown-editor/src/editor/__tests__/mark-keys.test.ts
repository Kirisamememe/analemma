import { EditorState, type StateCommand } from "@codemirror/state";
import { describe, expect, test } from "bun:test";

import { continueMark, deleteMark } from "../mark-keys";
import { markdownLanguage } from "../markdown-language";

const CURSOR = "|";

const run =
  (command: StateCommand) =>
  (scene: string): string | undefined => {
    const anchor = scene.indexOf(CURSOR);
    const results: string[] = [];

    command({
      state: EditorState.create({
        doc: scene.replace(CURSOR, ""),
        extensions: [markdownLanguage.extension],
        selection: { anchor },
      }),
      dispatch: ({ state }) => {
        const at = state.selection.main.head;

        results.push(`${state.sliceDoc(0, at)}${CURSOR}${state.sliceDoc(at)}`);
      },
    });

    return results[0];
  };

const entered = run(continueMark);
const deleted = run(deleteMark);

describe("箇条書きの Enter", () => {
  test("番号付きの項目の末尾では、次の番号で、同じ字下げの項目を始めること", () => {
    expect(entered("1. a\n2. b|")).toBe("1. a\n2. b\n3. |");
    expect(entered("- a\n  1. b\n  2. c|")).toBe("- a\n  1. b\n  2. c\n  3. |");
    expect(entered("9) a|")).toBe("9) a\n10) |");
  });

  test("記号の箇条書きの項目の末尾では、同じ記号と字下げの項目を始めること", () => {
    expect(entered("- a|")).toBe("- a\n- |");
    expect(entered("* a\n  + b|")).toBe("* a\n  + b\n  + |");
    expect(entered("- a\n\t-  b|")).toBe("- a\n\t-  b\n\t-  |");
  });

  test("番号は、ソースに書いた番号ではなく、表示している番号の次にすること", () => {
    expect(entered("1. a\n1. b|")).toBe("1. a\n1. b\n3. |");
  });

  test("途中の項目で押しても、後ろの項目の番号を書き換えないこと", () => {
    expect(entered("1. a|\n2. b")).toBe("1. a\n2. |\n2. b");
  });

  test("項目の途中では、カーソルの後ろの文字を、次の項目に移すこと", () => {
    expect(entered("- ab| cd")).toBe("- ab\n- |cd");
    expect(entered("- |ab")).toBe("- \n- |ab");
  });

  test("タスクリストでは、チェックの無いチェックボックスを続けること", () => {
    expect(entered("- [x] a|")).toBe("- [x] a\n- [ ] |");
  });

  test("引用の中では、引用の記号も続けること", () => {
    expect(entered("> - a|")).toBe("> - a\n> - |");
    expect(entered("> 1. a\n>    - b|")).toBe("> 1. a\n>    - b\n>    - |");
  });

  test("入れ子の中身の無い項目では、親の次の項目にすること", () => {
    expect(entered("1. a\n   - b\n   - |")).toBe("1. a\n   - b\n2. |");
    expect(entered("- a\n  - b\n  - |\n  - c")).toBe("- a\n  - b\n- |\n  - c");
  });

  test("入れ子の後ろの項目が箇条書きでなくなるときは、間に空行を挟むこと", () => {
    expect(entered("- a\n  1. b\n  2. |\n  3. c")).toBe(
      "- a\n  1. b\n- |\n\n  3. c",
    );
  });

  test("一番外の中身の無い項目では、空行を挟んで、箇条書きを終えること", () => {
    expect(entered("- a\n- |")).toBe("- a\n\n|");
    expect(entered("- [x] a\n- [ ] |")).toBe("- [x] a\n\n|");
    expect(entered("> - a\n> - |")).toBe("> - a\n>\n> |");
  });

  test("後ろに項目が続くときは、後ろにも空行を挟んで、箇条書きを終えること", () => {
    expect(entered("1. a\n2. |\n3. b")).toBe("1. a\n\n|\n\n3. b");
    expect(entered("> - a\n> - |\n> - b")).toBe("> - a\n>\n> |\n>\n> - b");
  });

  test("前の行に文字が無ければ、空行を足さずに、箇条書きを終えること", () => {
    expect(entered("- |")).toBe("|");
    expect(entered("- a\n\n- |")).toBe("- a\n\n|");
    expect(entered("> - a\n>\n> - |")).toBe("> - a\n>\n> |");
  });

  test("同じ行で始まる入れ子では、内側の項目を続けること", () => {
    expect(entered("- - a|")).toBe("- - a\n  - |");
  });

  test("記号より前、項目の続きの行、コード、箇条書きの外では、何もしないこと", () => {
    expect(entered("|- a")).toBe(undefined);
    expect(entered("- a\n  b|")).toBe(undefined);
    expect(entered("- ```ts|\n  x\n  ```")).toBe(undefined);
    expect(entered("段落|")).toBe(undefined);
  });

  test("HTML の中では、何もしないこと", () => {
    expect(entered("- <div>|\n  x\n  </div>")).toBe(undefined);
    expect(entered("- <?x|\n  y\n  ?>")).toBe(undefined);
  });
});

describe("引用の Enter", () => {
  test("引用の行では、同じ記号と字下げで、引用を続けること", () => {
    expect(entered("> a|")).toBe("> a\n> |");
    expect(entered("> > a|")).toBe("> > a\n> > |");
    expect(entered(">a|")).toBe(">a\n>|");
    expect(entered("> - a\n>   b|")).toBe("> - a\n>   b\n>   |");
  });

  test("行の途中では、カーソルの後ろの文字を、次の行に移すこと", () => {
    expect(entered("> ab| cd")).toBe("> ab\n> |cd");
  });

  test("箇条書きの中の引用では、項目の字下げを保って、引用を続けること", () => {
    expect(entered("- > a|")).toBe("- > a\n  > |");
    expect(entered("1. a\n   > b|")).toBe("1. a\n   > b\n   > |");
  });

  test("中身の無い行が1つなら、引用の中の空行として続けること", () => {
    expect(entered("> a\n> |")).toBe("> a\n> \n> |");
  });

  test("中身の無い行が2つ続いたら、空行を残して、一番内側の引用を終えること", () => {
    expect(entered("> a\n> \n> |")).toBe("> a\n\n|");
    expect(entered("> a\n>\n> |")).toBe("> a\n\n|");
    expect(entered("> > a\n> >\n> > |")).toBe("> > a\n> \n> |");
  });

  test("引用の中のコードでは、空行が続いても引用を続け、コードの字下げを残すこと", () => {
    expect(entered("> ```\n> x|\n> ```")).toBe("> ```\n> x\n> |\n> ```");

    expect(entered("> ```\n>   x|\n> ```")).toBe("> ```\n>   x\n>   |\n> ```");

    expect(entered("> ```\n> |    x\n> ```")).toBe(
      "> ```\n> \n> |    x\n> ```",
    );

    expect(entered("> ```\n> \n> |\n> ```")).toBe("> ```\n> \n> \n> |\n> ```");
  });

  test("記号より前と、記号の無い行では、何もしないこと", () => {
    expect(entered("|> a")).toBe(undefined);
    expect(entered("> a\nb|")).toBe(undefined);
  });
});

describe("記号を消す Backspace", () => {
  test("箇条書きの中身の初めでは、字下げを残して、記号を消すこと", () => {
    expect(deleted("- |a")).toBe("|a");
    expect(deleted("10. |a")).toBe("|a");
    expect(deleted("-   |a")).toBe("|a");
    expect(deleted("- a\n  - |")).toBe("- a\n  |");
  });

  test("タスクリストでは、チェックボックスも一緒に消すこと", () => {
    expect(deleted("- [x] |a")).toBe("|a");
  });

  test("消すと後ろの項目が箇条書きでなくなるときは、空行を挟むこと", () => {
    expect(deleted("1. |a\n2. b")).toBe("|a\n\n2. b");
    expect(deleted("1. |\n2. b")).toBe("|\n\n2. b");
    expect(deleted("1. [ ] |a\n2. b")).toBe("|a\n\n2. b");
    expect(deleted("1. |a\n    - b\n2. c")).toBe("|a\n    - b\n\n2. c");
    expect(deleted("1. a\n\n2. |b\n3. c")).toBe("1. a\n\n|b\n\n3. c");
    expect(deleted("1. # a\n2. |b\n3. c")).toBe("1. # a\n|b\n\n3. c");
    expect(deleted("> 1. |a\n> 2. b")).toBe("> |a\n>\n> 2. b");
    expect(deleted("- a\n  1. |b\n  2. c")).toBe("- a\n  |b\n\n  2. c");
  });

  test("後ろの項目が箇条書きのまま残るときは、空行を足さないこと", () => {
    expect(deleted("1. a\n2. |b\n3. c")).toBe("1. a\n|b\n3. c");
    expect(deleted("1. |a\n\n2. b")).toBe("|a\n\n2. b");
    expect(deleted("1. |a\n1. b")).toBe("|a\n1. b");
    expect(deleted("1. |a\n   - b\n2. c")).toBe("|a\n   - b\n2. c");
    expect(deleted("- |a\n- b")).toBe("|a\n- b");
  });

  test("引用の中身の初めでは、一番内側の記号を消すこと", () => {
    expect(deleted("> |a")).toBe("|a");
    expect(deleted("> > |a")).toBe("> |a");
    expect(deleted("> a\n> |b")).toBe("> a\n|b");
  });

  test("箇条書きと引用が重なるときは、カーソルに近い記号だけを消すこと", () => {
    expect(deleted("> - |a")).toBe("> |a");
    expect(deleted("- > |a")).toBe("- |a");
    expect(deleted("- - |a")).toBe("- |a");
  });

  test("中身の初めのほか、コードの中、記号の無い行では、何もしないこと", () => {
    expect(deleted("- a|")).toBe(undefined);
    expect(deleted("-|")).toBe(undefined);
    expect(deleted("-  | a")).toBe(undefined);
    expect(deleted(">  |a")).toBe(undefined);
    expect(deleted("> - a\n>   |b")).toBe(undefined);
    expect(deleted("> ```\n> |x\n> ```")).toBe(undefined);
    expect(deleted("> <?x\n> |y\n> ?>")).toBe(undefined);
    expect(deleted("|段落")).toBe(undefined);
  });
});
