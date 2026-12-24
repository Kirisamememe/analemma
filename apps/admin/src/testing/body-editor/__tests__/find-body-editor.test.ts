import { afterEach, expect, test } from "bun:test";

import { BODY_IMAGE_STATES } from "../body-image-states";
import { findBodyEditor } from "../find-body-editor";

import { openMarkdownEditor } from "@/features/articles/editor/open-markdown-editor";

afterEach(() => {
  document.body.replaceChildren();
});

test("後から開いたソースエディタを待ち、本文を読み、全体を書き換えられること", async () => {
  const changes = { count: 0 };
  const pane = document.createElement("section");

  pane.setAttribute("aria-label", "ソースエディタ");
  document.body.append(pane);

  const finding = findBodyEditor();

  const opened = openMarkdownEditor({
    doc: "# 冬の朝",
    onChange: () => {
      changes.count += 1;
    },
    coveredBottom: () => null,
    images: new Map(),
    loadingImage: BODY_IMAGE_STATES.loading,
    onMissingImage: () => undefined,
  });

  pane.append(opened.source);

  const editor = await finding;

  expect(editor.value()).toBe("# 冬の朝");

  editor.write("# 冬の夜\n\n書き足した");

  expect(opened.value()).toBe("# 冬の夜\n\n書き足した");
  expect(changes.count).toBe(1);

  opened.destroy();
});
