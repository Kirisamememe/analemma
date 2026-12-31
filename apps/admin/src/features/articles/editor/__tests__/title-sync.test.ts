import { describe, expect, test } from "bun:test";

import { type HeadingSource, createTitleSync } from "../title-sync";

/** 本文のエディタと同じく、H1 を書くと前後の空白を落とし、変更をその場で知らせる、fake のエディタ。 */
const createEditor = (initial: string | null) => {
  const state = { heading: initial, onChange: () => {} };

  const source: HeadingSource = {
    firstHeading: () => state.heading,
    setFirstHeading: (title) => {
      state.heading = title.trim();
      state.onChange();
    },
  };

  const typeHeading = (heading: string | null): void => {
    state.heading = heading;
    state.onChange();
  };

  const editOtherLine = (): void => {
    state.onChange();
  };

  return { state, source, typeHeading, editOtherLine };
};

const setUp = (initial: string | null) => {
  const editor = createEditor(initial);
  const written: string[] = [];

  const sync = createTitleSync(editor.source, (title) => {
    written.push(title);
  });

  editor.state.onChange = sync.fromBody;

  return { ...editor, sync, written };
};

describe("タイトルの欄と本文の最初の H1", () => {
  test("欄に入れた文字を H1 に書き、打っている途中の欄を書き戻さない", () => {
    const { state, sync, written, editOtherLine } = setUp("冬の朝");

    sync.fromTitle("冬の朝 ");

    expect(state.heading).toBe("冬の朝");
    expect(written).toEqual([]);

    editOtherLine();

    expect(written).toEqual([]);
  });

  test("本文で H1 を書き換えたら、欄に写す", () => {
    const { written, typeHeading } = setUp("冬の朝");

    typeHeading("冬の夜");

    expect(written).toEqual(["冬の夜"]);
  });

  test("本文のほかの行を変えても、欄を書き換えない", () => {
    const { written, editOtherLine } = setUp("冬の朝");

    editOtherLine();

    expect(written).toEqual([]);
  });

  test("H1 から欄に写すときにフォームが知らせる欄の変更は、本文に書き戻さない", () => {
    const editor = createEditor("冬の朝");
    const headings: string[] = [];
    const titleInput = { onChange: (_title: string): void => {} };

    const sync = createTitleSync(
      {
        ...editor.source,
        setFirstHeading: (title) => {
          headings.push(title);
          editor.source.setFirstHeading(title);
        },
      },
      (title) => {
        titleInput.onChange(title); // フォームは、書き換えた欄の変更を同じ流れで知らせる
      },
    );

    titleInput.onChange = sync.fromTitle;
    editor.state.onChange = sync.fromBody;

    editor.typeHeading("冬の夜");

    expect(headings).toEqual([]);

    sync.fromTitle("春の朝");

    expect(headings).toEqual(["春の朝"]);
  });

  test("H1 を消しても欄を残し、また H1 を書いたら写す", () => {
    const { written, typeHeading } = setUp("冬の朝");

    typeHeading(null);

    expect(written).toEqual([]);

    typeHeading("春の朝");

    expect(written).toEqual(["春の朝"]);
  });
});
