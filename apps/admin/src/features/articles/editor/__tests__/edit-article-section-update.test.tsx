import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  waitForElementToBeRemoved,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, spyOn, test } from "bun:test";

import * as updateButtons from "../../article-update-button";
import * as editorViews from "../article-editor";
import { EditArticleSection } from "../edit-article-section";
import * as infoFields from "../info/article-info-fields";

import { ARTICLE_BACKUPS } from "@/features/articles/saving/article-backup";
import * as displays from "@/features/articles/ui/editor/hooks/use-is-displayed";
import * as panes from "@/features/articles/ui/editor/panes/article-editor-panes";
import { createTestApp } from "@/testing/create-test-app";
import {
  CLOSED_PREVIEW,
  createFakeBodyEditors,
} from "@/testing/fake-body-editors";
import {
  type FakeArticleSeed,
  createArticleRoutes,
} from "@/testing/fake-routes/create-article-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const PUBLISHED: FakeArticleSeed = {
  title: "冬の朝",
  datetime: "2026-12-02T00:00:00Z",
  body: "# 冬の朝\n\n公開した本文",
  status: "published",
};

const OTHER: FakeArticleSeed = {
  title: "ほかの記事",
  datetime: "2026-12-01T00:00:00Z",
  status: "unpublished",
};

/** 最初の記事の編集の画面を描く。 */
const setUp = async (seeds: readonly FakeArticleSeed[]) => {
  const { routes } = createArticleRoutes({ articles: seeds });
  const app = createTestApp({ path: "/", routes });
  const { api, localDatabase } = app.router.options.context;

  const [{ drafts }, { articles }] = await Promise.all([
    api.admin.articles.drafts(),
    api.admin.articles.list(),
  ]);

  const id = drafts[0]?.id ?? articles[0]?.id ?? "";
  const other = articles[1];

  await app.router.load();

  const editors = createFakeBodyEditors();

  render(
    <EditArticleSection
      back={null}
      id={id}
      openEditor={editors.open}
      preview={CLOSED_PREVIEW}
    />,
    {
      wrapper: withAppProviders(app),
    },
  );

  await waitFor(() => {
    expect(editors.opened).toHaveLength(1);
  });

  const user = userEvent.setup();

  const rewrite = async (field: RegExp, text: string): Promise<void> => {
    await user.click(screen.getByRole("button", { name: "記事情報" }));

    const sheet = await screen.findByRole("dialog", { name: "記事情報" });
    const input = screen.getByRole("textbox", { name: field });
    await user.clear(input);

    if (text !== "") await user.type(input, text);

    await user.click(screen.getByRole("button", { name: "記事情報を閉じる" }));
    fireEvent(sheet, new Event("scrollend", { bubbles: true })); // happy-dom は、シートを動かす scroll の終わりを出さない

    await waitForElementToBeRemoved(sheet);
  };

  return {
    api,
    id,
    other,
    editors,
    user,
    rewrite,
    loadBackup: () => localDatabase.table(ARTICLE_BACKUPS).load(id),
    button: () => screen.getByRole("button", { name: "更新" }),
  };
};

/** 広い幅で記事情報の欄を開き、編集の画面の部品が描かれた回数を数える。 */
const watch = async (seeds: readonly FakeArticleSeed[]) => {
  const cleanups = new DisposableStack();

  const displayed = cleanups.use(
    spyOn(displays, "useIsDisplayed").mockReturnValue({
      attach: () => undefined,
      isDisplayed: true,
    }),
  );

  const spies = [
    spyOn(editorViews, "ArticleEditor"),
    spyOn(panes, "ArticleEditorPanes"),
    spyOn(infoFields, "ArticleInfoFields"),
  ].map((spy) => cleanups.use(spy));

  const buttons = cleanups.use(spyOn(updateButtons, "ArticleUpdateButton"));
  const screenUnderTest = await setUp(seeds);

  await screenUnderTest.user.click(
    screen.getByRole("button", { name: "記事情報" }),
  );

  expect(displayed).toHaveBeenCalled();

  return {
    ...screenUnderTest,
    counts: () => spies.map((spy) => spy.mock.calls.length),
    buttonCount: () => buttons.mock.calls.length,
    [Symbol.dispose]: () => {
      cleanups.dispose();
    },
  };
};

describe("EditArticleSection の「更新」", () => {
  test("下書きには「更新」を出さない", async () => {
    await setUp([{ title: "下書き", datetime: "2026-12-01T00:00:00Z" }]);

    expect(screen.queryByRole("button", { name: "更新" })).toBeNull();
  });

  test("書き換えるまでは押せず、押すと記事を書き換えてブラウザの書きかけを消し、また押せなくなる", async () => {
    const { api, id, editors, user, loadBackup, button } = await setUp([
      PUBLISHED,
    ]);

    expect(button().hasAttribute("disabled")).toBe(true);

    editors.opened[0]?.write("# 冬の朝\n\n書き直した本文");
    await waitFor(() => {
      expect(button().hasAttribute("disabled")).toBe(false);
    });

    await user.click(button());
    await screen.findByText("記事を更新しました。");

    expect(await api.admin.articles.get({ id })).toMatchObject({
      status: "published",
      body: "# 冬の朝\n\n書き直した本文",
    });
    expect(await loadBackup()).toEqual({ _tag: "Missing" });
    expect(button().hasAttribute("disabled")).toBe(true);

    editors.opened[0]?.write("# 冬の朝\n\nもう一度書き直した本文");
    await waitFor(() => {
      expect(button().hasAttribute("disabled")).toBe(false);
    });
    await user.click(button());

    await waitFor(async () => {
      expect(await api.admin.articles.get({ id })).toMatchObject({
        body: "# 冬の朝\n\nもう一度書き直した本文",
      });
    });
  });

  test("slug がほかの記事と重なっていたら、閉じていた記事情報の欄を開いて slug の欄に誤りを出し、直し始めると消す", async () => {
    const { api, id, other, user, rewrite, button } = await setUp([
      PUBLISHED,
      OTHER,
    ]);

    await rewrite(/slug/v, other?.slug ?? "");
    await user.click(button());

    const problem = "この slug は、ほかの記事が使っています。";

    await screen.findByText(problem);
    expect(await api.admin.articles.get({ id })).toMatchObject({
      body: PUBLISHED.body,
    });

    await user.type(
      await screen.findByRole("textbox", { name: /slug/v }),
      "-2",
    );

    await waitFor(() => {
      expect(screen.queryByText(problem)).toBeNull();
    });
  });

  test("タイトルが空なら、server に送らずに、タイトルの欄に誤りを出す", async () => {
    const { api, id, user, rewrite, button } = await setUp([PUBLISHED]);

    await rewrite(/タイトル/v, "");
    await user.click(button());

    await screen.findByText("タイトルを入力してください。");
    expect(await api.admin.articles.get({ id })).toMatchObject({
      title: "冬の朝",
    });
  });

  test("ほかのタブが先に書き換えていたら、書き換えずに、知らせずに最新の記事で開き直す", async () => {
    const { api, id, editors, user, button } = await setUp([PUBLISHED]);
    const opened = await api.admin.articles.get({ id });

    const written = await api.admin.articles.update({
      id,
      baseUpdatedAt: opened.updatedAt,
      slug: opened.slug,
      title: opened.title,
      datetime: opened.datetime,
      coverImageId: null,
      summary: null,
      body: "# 冬の朝\n\nほかのタブの本文",
    });

    editors.opened[0]?.write("# 冬の朝\n\n放っておいたタブの本文");
    await waitFor(() => {
      expect(button().hasAttribute("disabled")).toBe(false);
    });
    await user.click(button());

    await waitFor(() => {
      expect(editors.opened).toHaveLength(2);
    });
    expect(editors.opened[1]?.value()).toBe("# 冬の朝\n\nほかのタブの本文");
    expect(await api.admin.articles.get({ id })).toEqual(written);
    expect(screen.queryByText("記事を更新しました。")).toBeNull();
  });

  test("止まった後に、欄を直さずに送り直して書けたら、前の誤りを残さない", async () => {
    const { api, other, user, rewrite, button } = await setUp([
      PUBLISHED,
      OTHER,
    ]);

    await rewrite(/slug/v, other?.slug ?? "");
    await user.click(button());

    const problem = "この slug は、ほかの記事が使っています。";
    const sheet = await screen.findByRole("dialog", { name: "記事情報" });

    await screen.findByText(problem);
    await api.admin.articles.update({
      id: other?.id ?? "",
      baseUpdatedAt: other?.updatedAt ?? "",
      slug: "moved-away",
      title: other?.title ?? "",
      datetime: other?.datetime ?? "",
      coverImageId: null,
      summary: null,
      body: "",
    });
    await user.click(screen.getByRole("button", { name: "記事情報を閉じる" }));
    fireEvent(sheet, new Event("scrollend", { bubbles: true }));
    await waitForElementToBeRemoved(sheet);
    await user.click(button());
    await screen.findByText("記事を更新しました。");

    await user.click(screen.getByRole("button", { name: "記事情報" }));
    await screen.findByRole("dialog", { name: "記事情報" });

    expect(screen.queryByText(problem)).toBeNull();
  });

  describe("再レンダリング", () => {
    test("書きかけが変わったとき・送っている間・書けたときに、「更新」のボタンのほかの編集の画面を再レンダリングしない", async () => {
      using watched = await watch([PUBLISHED]);
      const { editors, user, button, counts, buttonCount } = watched;
      const before = counts();
      const drawn = buttonCount();

      expect(Math.min(...before)).toBeGreaterThan(0);

      editors.opened[0]?.write("# 冬の朝\n\n書き直した本文");
      await waitFor(() => {
        expect(button().hasAttribute("disabled")).toBe(false);
      });
      await user.click(button());
      await screen.findByText("記事を更新しました。");

      expect(button().hasAttribute("disabled")).toBe(true);
      expect(counts()).toEqual(before);
      expect(buttonCount()).toBeGreaterThan(drawn);
      expect(editors.opened).toHaveLength(1);
    });

    test("記事情報の欄を開いたまま欄の誤りで止まっても、編集の画面を再レンダリングせず、エディタを開き直さない", async () => {
      using watched = await watch([PUBLISHED, OTHER]);
      const { editors, other, user, button, counts } = watched;
      const slug = screen.getByRole("textbox", { name: /slug/v });

      await user.clear(slug);
      await user.type(slug, other?.slug ?? "");

      const before = counts();

      await user.click(button());
      await screen.findByText("この slug は、ほかの記事が使っています。");

      expect(counts()).toEqual(before);
      expect(editors.opened).toHaveLength(1);
    });
  });
});
