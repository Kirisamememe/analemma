import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, spyOn, test } from "bun:test";

import * as editorViews from "../article-editor";
import { EditArticleSection } from "../edit-article-section";
import * as formatControls from "../toolbar/format-controls";

import * as panes from "@/features/articles/ui/editor/panes/article-editor-panes";
import { findBodyEditor } from "@/testing/body-editor/find-body-editor";
import { CLOSED_PREVIEW } from "@/testing/closed-preview";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

/** 編集の画面を開いて変換中の画像を1枚書き、変換中の絵が出るまで待つ。 */
const openWithConvertingImage = async () => {
  const library = createImageRoutes([
    { title: "変換中の画像", status: "processing" },
  ]);

  const getMany = library.routes["admin/images/getMany"];
  const loads = { count: 0 };

  const app = createTestApp({
    path: "/",
    routes: {
      ...createArticleRoutes({
        articles: [{ title: "冬の朝", datetime: "2026-12-01T00:00:00Z" }],
      }).routes,
      "admin/images/getMany": (input) => {
        loads.count += 1;

        return getMany(input);
      },
    },
  });

  await app.router.load();

  const { unmount } = render(
    <EditArticleSection
      back={null}
      id="019c0000-0000-7000-8000-000000000001"
      preview={CLOSED_PREVIEW}
    />,
    { wrapper: withAppProviders(app) },
  );

  const editor = await findBodyEditor();

  editor.write(`# 冬の朝\n\n::image{#${library.images()[0]?.id ?? ""}}\n`);
  await screen.findByRole("img", { name: "画像を変換しています" });

  return { loads, unmount };
};

test("変換中の画像を取り直している間は、エディタの中の表示を変えず、画面も再レンダリングしない", async () => {
  using editor = spyOn(editorViews, "ArticleEditor");
  using editorPanes = spyOn(panes, "ArticleEditorPanes");
  using controls = spyOn(formatControls, "FormatControls");

  const { loads } = await openWithConvertingImage();
  const changes: MutationRecord[] = [];

  const observer = new MutationObserver((records) => {
    changes.push(...records);
  });

  observer.observe(screen.getByRole("region", { name: "WYSIWYG エディタ" }), {
    attributes: true,
    childList: true,
    subtree: true,
  });

  const rendered = () =>
    [editor, editorPanes, controls].map((spy) => spy.mock.calls.length);

  const before = rendered();

  await waitFor(
    () => {
      expect(loads.count).toBe(2);
    },
    { timeout: 4000 },
  );
  await Bun.sleep(20);

  expect(changes).toEqual([]);
  expect(rendered()).toEqual(before);
});

test("編集の画面を離れたら、変換中の画像を取り直さない", async () => {
  const { loads, unmount } = await openWithConvertingImage();

  unmount();
  await Bun.sleep(2500);

  expect(loads.count).toBe(1);
});
