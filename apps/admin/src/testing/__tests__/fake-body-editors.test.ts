import { describe, expect, test } from "bun:test";

import { createFakeBodyEditors } from "../fake-body-editors";

import { BODY_IMAGE_STATES } from "@/testing/body-editor/body-image-states";

/** 作り物のエディタを1つ開き、変わったことを知らせた回数を数える。 */
const openOne = (doc: string) => {
  const editors = createFakeBodyEditors();
  const changes = { count: 0 };

  const editor = editors.open({
    doc,
    onChange: () => {
      changes.count += 1;
    },
    coveredBottom: () => null,
    images: new Map(),
    loadingImage: BODY_IMAGE_STATES.loading,
    onMissingImage: () => undefined,
  });

  return { editors, editor, changes, opened: editors.opened[0] };
};

describe("createFakeBodyEditors", () => {
  test("開いたエディタを記録し、書き換えた本文を返して、変わったことを知らせる", () => {
    const { editor, changes, opened } = openOne("# 冬の朝\n\n書き始め");

    opened?.write("# 冬の朝\n\n書き足した");

    expect(opened?.value()).toBe("# 冬の朝\n\n書き足した");
    expect(editor.value()).toBe("# 冬の朝\n\n書き足した");
    expect(editor.canUndo()).toBe(true);
    expect(changes.count).toBe(1);
  });

  test("最初の H1 を読み、書くときは置き換えるか、無ければ先頭に足して、書いた順に記録する", () => {
    const { editor, opened } = openOne("本文だけ");

    expect(editor.firstHeading()).toBeNull();

    editor.setFirstHeading("霜の朝");
    editor.setFirstHeading("冬の終わり");

    expect(opened?.value()).toBe("# 冬の終わり\n\n本文だけ");
    expect(opened?.headings()).toEqual(["霜の朝", "冬の終わり"]);
  });

  test("片付けたことを記録する", () => {
    const { editor, opened } = openOne("");

    expect(opened?.isDestroyed()).toBe(false);

    editor.destroy();

    expect(opened?.isDestroyed()).toBe(true);
  });
});
