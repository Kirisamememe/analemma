import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const shore = { id: "019b0000-0000-7000-8000-00000000000a", name: "海" };
const dusk = { id: "019b0000-0000-7000-8000-00000000000b", name: "夕景" };
const print = { id: "019b0000-0000-7000-8000-00000000000c", name: "プリント" };

const conditions = (): HTMLElement =>
  screen.getByRole("button", { name: /^絞り込みの条件/v });

/** 絞り込みの条件の Popover を開き、その中を返す。 */
const openConditions = async (user: UserEvent): Promise<HTMLElement> => {
  await user.click(conditions());

  return screen.findByRole("dialog", { name: "絞り込みの条件" });
};

test("チップには全画像の枚数、複数選んだ一致条件には各条件の枚数が付き、解除すると全件に戻る", async () => {
  const server = createImageRoutes({
    tags: [dusk, shore, print],
    images: [
      { title: "港", tags: [shore, dusk] },
      { title: "浜", tags: [shore], published: false },
      { title: "夕焼け", tags: [dusk, print] },
      ...Array.from({ length: 49 }, () => ({ title: "夕焼け", tags: [dusk] })),
      { title: "未整理", status: "interrupted" },
    ],
  });

  renderApp({ path: "/images", routes: server.routes });
  const user = userEvent.setup();

  const all = await screen.findByRole("button", {
    name: "すべて",
    description: "53枚",
  });

  const sea = screen.getByRole("button", { name: "海", description: "2枚" });
  expect(conditions().textContent).toContain("変換失敗 1");
  await user.click(sea);
  await waitFor(() => {
    expect(conditions().textContent).toBe("絞り込みの条件公開中 1非公開 1");
  });
  await user.click(
    screen.getByRole("button", { name: "夕景", description: "51枚" }),
  );
  await waitFor(() => {
    expect(conditions().textContent).toBe(
      "絞り込みの条件公開中 51非公開 1いずれかのタグを含む",
    );
  });
  let dialog = await openConditions(user);
  await within(dialog).findByRole("radio", {
    name: "いずれかを含む 52枚",
    checked: true,
  });
  await user.click(
    within(dialog).getByRole("radio", { name: "すべて含む 1枚" }),
  );
  await user.keyboard("{Escape}");

  const image = await screen.findByRole("link", {
    name: /港$/v,
    description: /夕景.*海/v,
  });

  expect(image).toBeDefined();
  expect(conditions().textContent).toBe(
    "絞り込みの条件公開中 1すべてのタグを含む",
  );
  await user.click(screen.getByRole("button", { name: "プリント" }));
  await screen.findByRole("heading", { name: "条件に合う画像がありません" });
  dialog = await openConditions(user);
  await user.click(
    within(dialog).getByRole("button", { name: "絞り込みを解除" }),
  );
  expect(document.activeElement === all).toBe(true);
  expect(
    await screen.findByRole("button", { name: "さらに読み込む" }),
  ).toBeDefined();
  await user.click(
    screen.getByRole("button", { name: "タグ無し", description: "1枚" }),
  );
  await screen.findByRole("link", { name: /未整理/v });
  expect(screen.queryByRole("link", { name: /港$/v })).toBeNull();
  await user.click(sea);
  await screen.findByRole("link", { name: /港$/v });
  expect(screen.queryByRole("link", { name: /未整理/v })).toBeNull();
  expect(sea.getAttribute("aria-pressed")).toBe("true");
});

test("タグを個別に外す間は一致条件を保ち、解除またはタグ無しを選ぶと「いずれかを含む」に戻る", async () => {
  const server = createImageRoutes({
    tags: [shore, dusk],
    images: [{ tags: [shore, dusk] }, { tags: [dusk] }, {}],
  });

  renderApp({ path: "/images", routes: server.routes });
  const user = userEvent.setup();
  const sea = await screen.findByRole("button", { name: shore.name });
  const evening = screen.getByRole("button", { name: dusk.name });

  const matchAll = async () => {
    const dialog = await openConditions(user);
    await user.click(
      within(dialog).getByRole("radio", { name: /^すべて含む/v }),
    );
    await user.keyboard("{Escape}");
  };

  const expectMatch = async (name: RegExp) => {
    const dialog = await openConditions(user);
    await within(dialog).findByRole("radio", { name, checked: true });
    await user.keyboard("{Escape}");
  };

  await user.click(sea);
  await user.click(evening);
  await matchAll();
  await user.click(evening);
  await waitFor(() => {
    expect(conditions().textContent).not.toContain("タグを含む");
  });
  await user.click(evening);
  await expectMatch(/^すべて含む/v);

  const resets = [
    async () => {
      const dialog = await openConditions(user);
      await user.click(
        within(dialog).getByRole("button", { name: "絞り込みを解除" }),
      );
    },
    async () => {
      await user.click(screen.getByRole("button", { name: "タグ無し" }));
    },
    async () => {
      await user.click(screen.getByRole("button", { name: "すべて" }));
    },
  ];

  for (const reset of resets) {
    await reset();
    await user.click(sea);
    await user.click(evening);
    await expectMatch(/^いずれかを含む/v);
    await matchAll();
  }
});

test("画像が付いていないタグは絞り込みに出さず、選んでいる間だけ外せるように残す", async () => {
  const server = createImageRoutes({
    tags: [shore, dusk, print],
    images: [{ title: "港", tags: [shore] }],
  });

  const tags = encodeURIComponent(JSON.stringify([print.id]));
  renderApp({ path: `/images?tags=${tags}`, routes: server.routes });
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "条件に合う画像がありません" });

  const chip = await screen.findByRole("button", {
    name: print.name,
    pressed: true,
  });

  expect(screen.queryByRole("button", { name: dusk.name })).toBeNull();
  await user.click(chip);
  await screen.findByRole("link", { name: /港$/v });
  expect(screen.getByRole("button", { name: shore.name })).toBeDefined();
  expect(screen.queryByRole("button", { name: print.name })).toBeNull();
});

test("選んでいる画像の付いていないタグをキーボードで外してチップが消えるときは「すべて」に、残るタグのチップは自分に focus を保つ", async () => {
  const server = createImageRoutes({
    tags: [shore, dusk, print],
    images: [{ title: "港", tags: [shore, dusk] }],
  });

  const tags = encodeURIComponent(JSON.stringify([print.id, shore.id]));
  renderApp({ path: `/images?tags=${tags}`, routes: server.routes });
  const user = userEvent.setup();

  const unused = await screen.findByRole("button", {
    name: print.name,
    pressed: true,
  });

  unused.focus();
  await user.keyboard("{Enter}");

  await waitFor(() => {
    expect(screen.queryByRole("button", { name: print.name })).toBeNull();
  });

  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "すべて" }),
  );

  const used = screen.getByRole("button", { name: shore.name, pressed: true });
  used.focus();
  await user.keyboard("{Enter}");
  await screen.findByRole("button", { name: shore.name, pressed: false });
  expect(document.activeElement).toBe(used);
});

test("状態とタグの一致条件を組み合わせ、0枚になった状態も外せる。解除すると並び順だけを保つ", async () => {
  const server = createImageRoutes({
    tags: [shore, dusk],
    images: [
      { title: "港", tags: [shore, dusk] },
      { title: "浜", tags: [shore], published: false },
      { title: "未整理" },
    ],
  });

  const tags = encodeURIComponent(JSON.stringify([shore.id, dusk.id]));

  const { history } = renderApp({
    path: `/images?tags=${tags}&order=taken`,
    routes: server.routes,
  });

  const user = userEvent.setup();

  const all = await screen.findByRole("button", {
    name: "すべて",
    description: "3枚",
  });

  const dialog = within(await openConditions(user));

  const unpublished = await dialog.findByRole("checkbox", {
    name: "非公開 1枚",
  });

  await user.click(unpublished);
  await dialog.findByRole("radio", { name: "いずれかを含む 1枚" });
  expect(document.activeElement).toBe(unpublished);
  expect(dialog.getByRole("checkbox", { name: "公開中 1枚" })).toBeDefined();
  await user.click(dialog.getByRole("radio", { name: "すべて含む 0枚" }));
  await dialog.findByRole("checkbox", { name: "非公開 0枚", checked: true });
  expect(new URLSearchParams(history.location.search).get("statuses")).toBe(
    '["unpublished"]',
  );
  await user.keyboard("{Escape}");
  await screen.findByRole("heading", { name: "条件に合う画像がありません" });
  expect(conditions().textContent).toContain(
    "非公開 0 絞り込み中すべてのタグを含む",
  );
  const reopened = within(await openConditions(user));
  await user.click(
    reopened.getByRole("checkbox", { name: "非公開 0枚", checked: true }),
  );
  await waitFor(() => {
    expect(
      new URLSearchParams(history.location.search).get("statuses"),
    ).toBeNull();
  });
  await user.click(reopened.getByRole("button", { name: "絞り込みを解除" }));
  await screen.findByRole("link", { name: /未整理/v });
  expect(document.activeElement).toBe(all);
  expect(history.location.search).toBe("?order=taken");
});

test("タグ列の「すべて」はタグの絞り込みだけを解除し、状態の絞り込みは保つ", async () => {
  const server = createImageRoutes({
    tags: [shore],
    images: [
      { title: "港", tags: [shore], published: false },
      { title: "浜", published: false },
      { title: "沖" },
    ],
  });

  const tags = encodeURIComponent(JSON.stringify([shore.id]));

  const { history } = renderApp({
    path: `/images?tags=${tags}&statuses=${encodeURIComponent('["unpublished"]')}&order=taken`,
    routes: server.routes,
  });

  const user = userEvent.setup();
  const all = await screen.findByRole("button", { name: "すべて" });
  expect(all.getAttribute("aria-pressed")).toBe("false");

  await user.click(all);
  await screen.findByRole("link", { name: /浜/v });
  expect(screen.queryByRole("link", { name: /沖/v })).toBeNull();
  expect(all.getAttribute("aria-pressed")).toBe("true");
  expect(new URLSearchParams(history.location.search).get("tags")).toBeNull();
  expect(new URLSearchParams(history.location.search).get("statuses")).toBe(
    '["unpublished"]',
  );
  expect(new URLSearchParams(history.location.search).get("order")).toBe(
    "taken",
  );
});

test("状態だけで絞った空の一覧からすべての画像を表示できる", async () => {
  const server = createImageRoutes([{ title: "港" }]);
  renderApp({ path: "/images?statuses=failed", routes: server.routes });
  const all = await screen.findByRole("button", { name: "すべて" });
  await userEvent.click(
    await screen.findByRole("button", { name: "すべての画像を表示" }),
  );
  await screen.findByRole("link", { name: /港/v });
  expect(document.activeElement).toBe(all);
});

test("変換中の最後の画像が外れたら、結果を知らせて空の一覧に focus を移す", async () => {
  const server = createImageRoutes([{ title: "港", status: "processing" }]);
  server.replyNext("admin/images/counts", () => ({
    error: "SERVICE_UNAVAILABLE",
    defined: false,
  }));

  const { calls } = renderApp({
    path: "/images?statuses=processing",
    routes: server.routes,
  });

  const link = await screen.findByRole("link", { name: /港/v });
  await waitFor(() => {
    expect(calls).toContain("admin/images/get");
  });
  link.focus();
  server.convert(server.images()[0]?.id ?? "", { status: "unreadable" });

  const empty = await screen.findByRole(
    "region",
    { name: "条件に合う画像がありません" },
    { timeout: 4000 },
  );

  await screen.findByText("「港」を変換できませんでした");
  expect(calls.filter((path) => path === "admin/images/list")).toHaveLength(2);
  expect(document.activeElement === empty).toBe(true);
  await userEvent.tab();
  expect(
    document.activeElement ===
      screen.getByRole("button", { name: "すべての画像を表示" }),
  ).toBe(true);
}, 8000);
