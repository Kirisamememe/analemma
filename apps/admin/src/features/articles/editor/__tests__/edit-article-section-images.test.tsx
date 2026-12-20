import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, expect, spyOn, test } from "bun:test";

import * as editorViews from "../article-editor";
import { EditArticleSection } from "../edit-article-section";
import * as formatControls from "../toolbar/format-controls";

import * as panes from "@/features/articles/ui/editor/panes/article-editor-panes";
import { createTestApp } from "@/testing/create-test-app";
import {
  CLOSED_PREVIEW,
  createFakeBodyEditors,
} from "@/testing/fake-body-editors";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

/** 変換中の画像を1枚書いた編集の画面を開き、その画像を読ませる。 */
const openWithConvertingImage = async () => {
  const library = createImageRoutes([
    { title: "変換中の画像", status: "processing" },
  ]);

  const getMany = library.routes["admin/images/getMany"];
  const loads = { count: 0 };
  const editors = createFakeBodyEditors();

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

  const screen = render(
    <EditArticleSection
      back={null}
      id="019c0000-0000-7000-8000-000000000001"
      openEditor={editors.open}
      preview={CLOSED_PREVIEW}
    />,
    { wrapper: withAppProviders(app) },
  );

  await waitFor(() => {
    expect(editors.opened.length).toBe(1);
  });

  const [opened] = editors.opened;

  opened?.requestImage(library.images()[0]?.id ?? "");
  await waitFor(() => {
    expect(opened?.imageMaps().length).toBe(1);
  });

  return { opened, loads, screen };
};

test("変換中の画像を取り直している間は、エディタに一覧を渡さず、画面も再レンダリングしない", async () => {
  using editor = spyOn(editorViews, "ArticleEditor");
  using editorPanes = spyOn(panes, "ArticleEditorPanes");
  using controls = spyOn(formatControls, "FormatControls");

  const { opened, loads } = await openWithConvertingImage();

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

  expect(opened?.imageMaps().length).toBe(1);
  expect(rendered()).toEqual(before);
});

test("編集の画面を離れたら、変換中の画像を取り直さない", async () => {
  const { loads, screen } = await openWithConvertingImage();

  screen.unmount();
  await Bun.sleep(2500);

  expect(loads.count).toBe(1);
});
