import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import * as shelves from "../ui/drafts/draft-shelf";
import * as rows from "../ui/row/article-row";

import * as filterPopovers from "@/components/list-filters/filter-popover";
import * as tagChoices from "@/components/list-filters/ui/tag-choice";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const SEA = { id: "019d0000-0000-7000-8000-00000000000a", name: "海" };
const SKY = { id: "019d0000-0000-7000-8000-00000000000b", name: "空" };

const createServer = () =>
  createArticleRoutes({
    articles: [
      { title: "Idea", datetime: "2026-12-01T12:00:00Z" },
      {
        title: "Winter",
        datetime: "2026-11-01T12:00:00Z",
        status: "published",
        tags: [SEA],
      },
      {
        title: "Autumn",
        datetime: "2026-10-01T12:00:00Z",
        publishedAt: "2026-12-02T12:00:00Z",
        status: "unpublished",
        tags: [SKY],
      },
    ],
  });

test("並び順を選び直すと記事を並べ直し、下書きの棚と絞り込み Popover は再レンダリングしない", async () => {
  const user = userEvent.setup();
  using shelf = spyOn(shelves, "DraftShelf");
  using popover = spyOn(filterPopovers, "FilterPopover");

  renderApp({ path: "/articles", routes: createServer().routes });
  await screen.findByRole("link", { name: "Idea" });
  await screen.findByRole("link", { name: "Winter" });
  const before = [shelf.mock.calls.length, popover.mock.calls.length];

  await user.click(screen.getByRole("radio", { name: "公開順" }));
  await screen.findByRole("radio", { name: "公開順", checked: true });

  const titles = screen
    .getAllByRole("link")
    .map((link) => link.textContent)
    .filter((title) => title === "Winter" || title === "Autumn");

  expect(titles).toEqual(["Autumn", "Winter"]);
  expect([shelf.mock.calls.length, popover.mock.calls.length]).toEqual(before);
});

test("タグを選ぶと記事を絞り込み、ほかのタグのチップ・下書きの棚・残る記事の行を再レンダリングしない", async () => {
  const user = userEvent.setup();
  using shelf = spyOn(shelves, "DraftShelf");
  using chip = spyOn(tagChoices, "TagChoice");
  using row = spyOn(rows.ArticleRow, "type");

  renderApp({ path: "/articles", routes: createServer().routes });
  await screen.findByRole("link", { name: "Autumn" });
  await screen.findByRole("button", { name: "空" });

  const skyChips = () =>
    chip.mock.calls.filter(([props]) => props.name === "空").length;

  const winterRows = () =>
    row.mock.calls.filter(([props]) => props.article.title === "Winter").length;

  const before = [shelf.mock.calls.length, skyChips(), winterRows()];

  await user.click(screen.getByRole("button", { name: "海" }));
  await screen.findByRole("button", { name: "海", pressed: true });

  expect(screen.queryByRole("link", { name: "Autumn" })).toBeNull();
  expect(screen.getByRole("link", { name: "Winter" })).toBeDefined();
  expect([shelf.mock.calls.length, skyChips(), winterRows()]).toEqual(before);
});

test("状態で絞り込んでも、残る記事の行を再レンダリングしない", async () => {
  const user = userEvent.setup();
  using row = spyOn(rows.ArticleRow, "type");

  renderApp({ path: "/articles", routes: createServer().routes });
  await screen.findByRole("link", { name: "Winter" });

  const winterRows = () =>
    row.mock.calls.filter(([props]) => props.article.title === "Winter").length;

  const before = winterRows();

  await user.click(screen.getByRole("button", { name: /^絞り込みの条件/v }));
  await user.click(await screen.findByRole("checkbox", { name: "公開中 1件" }));

  await waitFor(() => {
    expect(screen.queryByRole("link", { name: "Autumn" })).toBeNull();
  });
  expect(winterRows()).toBe(before);
});

test("絞り込みを解除すると、先頭の「すべて」チップへ focus を戻す", async () => {
  const user = userEvent.setup();

  renderApp({ path: "/articles", routes: createServer().routes });
  await screen.findByRole("link", { name: "Winter" });

  await user.click(screen.getByRole("button", { name: "海" }));
  await screen.findByRole("button", { name: "海", pressed: true });

  await user.click(screen.getByRole("button", { name: /^絞り込みの条件/v }));
  await user.click(
    await screen.findByRole("button", { name: "絞り込みを解除" }),
  );

  const all = screen.getByRole("button", { name: "すべて" });

  await waitFor(() => {
    expect(document.activeElement === all).toBe(true);
  });
});

test("最後の下書きを非公開として保存すると、棚が閉じて「すべて」チップへ focus を移す", async () => {
  const user = userEvent.setup();

  renderApp({ path: "/articles", routes: createServer().routes });
  await screen.findByRole("link", { name: "Idea" });

  await user.click(screen.getByRole("button", { name: "「Idea」の操作" }));
  await user.click(
    await screen.findByRole("menuitem", { name: "非公開として保存" }),
  );

  await screen.findByText("「Idea」を非公開として保存しました。");
  const all = screen.getByRole("button", { name: "すべて" });

  await waitFor(() => {
    expect(document.activeElement === all).toBe(true);
  });
});
