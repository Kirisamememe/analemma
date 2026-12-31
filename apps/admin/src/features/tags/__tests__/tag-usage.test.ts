import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { createTagRoutes } from "@/testing/fake-routes/create-tag-routes";
import { sampleTag } from "@/testing/fake-routes/tags/sample-tag";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const mountain = sampleTag("山");
const unused = sampleTag("プリント候補");

test("記事やページモジュールだけで使っているタグには、件数を出して削除を置かず、使用件数の合計の多い順に並べる", async () => {
  const diary = sampleTag("手記");
  const front = sampleTag("トップ");

  const { routes } = createTagRoutes({
    tags: [unused, mountain, diary, front],
    pinned: [front.id],
    uses: {
      images: () => [[mountain.id]],
      articles: () => [[mountain.id, diary.id], [diary.id], [diary.id]],
      pageModules: () => [[front.id]],
    },
  });

  renderApp({ path: "/tags", routes });
  await screen.findByText("記事 3");

  expect(
    screen.getAllByRole("row").map(({ textContent }) => textContent),
  ).toEqual(["トップページモジュール 1解除"]);
  expect(
    within(screen.getByRole("main"))
      .getAllByRole("listitem")
      .map(({ textContent }) => textContent),
  ).toEqual([
    "手記記事 3固定",
    "山画像 1・記事 1固定",
    `${unused.name}未使用固定`,
  ]);
  expect(
    screen
      .getAllByRole("button", { name: /を削除$/v })
      .map((control) => control.getAttribute("aria-label")),
  ).toEqual([`「${unused.name}」を削除`]);
});

test("一覧を開いた後にページモジュールが使い始めたタグの固定を外せなかったら、使用件数も新しくする", async () => {
  let pages: readonly (readonly string[])[] = [];

  const { routes } = createTagRoutes({
    tags: [mountain],
    pinned: [mountain.id],
    uses: { pageModules: () => pages },
  });

  renderApp({ path: "/tags", routes });
  await screen.findByText("未使用");
  pages = [[mountain.id]];
  await userEvent.click(
    screen.getByRole("button", { name: "「山」の固定を解除" }),
  );

  await screen.findByRole("dialog", { name: "「山」の固定は解除できません" });
  await screen.findByText("ページモジュール 1");
});
