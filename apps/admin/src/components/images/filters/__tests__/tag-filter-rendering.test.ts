import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import * as buttons from "@analemma/ui/primitives/button";

import * as filterPopovers from "@/components/list-filters/filter-popover";
import * as summaries from "@/components/list-filters/ui/filter-popover/filter-summary";
import * as orders from "@/components/list-filters/ui/list-order";
import * as tagChoices from "@/components/list-filters/ui/tag-choice";
import { IMAGE_COUNTS_KEY } from "@/queries/image-counts-query";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const sea = { id: "019b0000-0000-7000-8000-00000000000a", name: "海" };
const sky = { id: "019b0000-0000-7000-8000-00000000000b", name: "空" };
const moon = { id: "019b0000-0000-7000-8000-00000000000c", name: "月" };

const library = {
  tags: [sea, sky, moon],
  images: [
    { title: "水平線", tags: [sea, sky] },
    { title: "波", tags: [sea] },
    { title: "月夜", tags: [moon] },
  ],
};

const conditions = (): HTMLElement =>
  screen.getByRole("button", { name: /^絞り込みの条件/v });

test("タグを選んでも、ほかのタグと並べ替えを再レンダリングせず、並べ替えても絞り込みのボタンと Popover を再レンダリングしない", async () => {
  using button = spyOn(buttons, "Button");
  using chip = spyOn(tagChoices, "TagChoice");
  using group = spyOn(orders, "ListOrder");
  using filter = spyOn(filterPopovers, "FilterPopover");
  const server = createImageRoutes(library);
  renderApp({ path: "/images", routes: server.routes });
  const user = userEvent.setup();
  const other = await screen.findByRole("button", { name: "月" });
  const order = screen.getByRole("radio", { name: "撮影日時順" });

  const otherButtons = () =>
    button.mock.calls.filter(([props]) => props["aria-label"] === "月").length;

  const orderGroups = () => group.mock.calls.length;

  const otherChips = () =>
    chip.mock.calls.filter(([props]) => props.name === "月").length;

  const renders = () => [otherButtons(), orderGroups(), otherChips()] as const;
  const initial = renders();
  expect(initial.every((count) => count > 0)).toBe(true);

  await user.click(screen.getByRole("button", { name: "海" }));
  await screen.findByRole("button", { name: "海", pressed: true });
  await waitFor(() => {
    expect(conditions().textContent).toBe("絞り込みの条件公開中 2");
  });
  expect(screen.getByRole("button", { name: "月" }) === other).toBe(true);
  expect(renders()).toEqual(initial);
  expect(filter).toHaveBeenCalled();
  filter.mockClear();
  await user.click(order);
  await screen.findByRole("radio", { name: "撮影日時順", checked: true });
  expect(filter).not.toHaveBeenCalled();
  expect(otherButtons()).toBe(initial[0]);
});

test("一致条件を切り替えても、両方の枚数と選択済みのタグを保ち、画像と状態別の枚数を取り直す", async () => {
  using button = spyOn(buttons, "Button");
  const server = createImageRoutes(library);
  const tags = encodeURIComponent(JSON.stringify([sea.id, sky.id]));

  const { calls } = renderApp({
    path: `/images?tags=${tags}`,
    routes: server.routes,
  });

  const user = userEvent.setup();
  await user.click(
    await screen.findByRole("button", { name: /^絞り込みの条件/v }),
  );
  const dialog = await screen.findByRole("dialog", { name: "絞り込みの条件" });

  const any = await within(dialog).findByRole("radio", {
    name: "いずれかを含む 2枚",
    checked: true,
  });

  const all = within(dialog).getByRole("radio", { name: "すべて含む 1枚" });

  const chips = () =>
    button.mock.calls.filter(([props]) => props["aria-pressed"] !== undefined)
      .length;

  const countRequests = () =>
    calls.filter((path) => path === "admin/images/counts").length;

  const before = [chips(), countRequests()] as const;
  expect(before.every((count) => count > 0)).toBe(true);

  await user.click(all);
  await within(dialog).findByRole("radio", {
    name: "すべて含む 1枚",
    checked: true,
  });
  expect(
    within(dialog).getByRole("radio", { name: "いずれかを含む 2枚" }) === any,
  ).toBe(true);
  expect(document.activeElement === all).toBe(true);
  await user.keyboard("{Escape}");
  await screen.findByRole("link", { name: /水平線$/v });
  expect(screen.queryByRole("link", { name: /波$/v })).toBeNull();
  expect(chips()).toBe(before[0]);
  expect(countRequests()).toBe(2);
  expect(conditions().textContent).toContain("公開中 1すべてのタグを含む");
});

test("タグを加えて集計を待つ間は一致条件に枚数を添えず、届いたら同じ radio に添え、取り直しても変わらない部品を再レンダリングしない", async () => {
  using filter = spyOn(filterPopovers, "FilterPopover");
  using summary = spyOn(summaries, "FilterSummary");
  using button = spyOn(buttons, "Button");

  const images = [
    ...library.images.slice(0, 2),
    ...Array.from({ length: 27 }, () => ({ tags: [sea] })),
    ...Array.from({ length: 71 }, () => ({ tags: [moon] })),
  ];

  const server = createImageRoutes({ tags: library.tags, images });

  const byTag = [
    { tagId: sea.id, count: 29 },
    { tagId: sky.id, count: 1 },
    { tagId: moon.id, count: 71 },
  ];

  const tags = encodeURIComponent(JSON.stringify([sea.id, sky.id]));

  const { queryClient } = renderApp({
    path: `/images?tags=${tags}`,
    routes: server.routes,
  });

  const user = userEvent.setup();

  const opener = await screen.findByRole("button", {
    name: /^絞り込みの条件/v,
  });

  const pending = Promise.withResolvers<boolean>();
  server.replyNext("admin/images/counts", async () => {
    await pending.promise;
    return {
      output: {
        total: 100,
        untagged: 0,
        any: 100,
        all: 0,
        byStatus: [{ status: "published", count: 100 }],
        byTag: byTag.map((item) => ({ ...item })),
      },
    };
  });
  await user.click(screen.getByRole("button", { name: "月" }));
  await screen.findByRole("button", { name: "月", pressed: true });
  expect(filter).toHaveBeenCalled();
  expect(summary).toHaveBeenCalled();
  filter.mockClear();
  summary.mockClear();
  await user.click(screen.getByRole("radio", { name: "撮影日時順" }));
  await screen.findByRole("radio", { name: "撮影日時順", checked: true });
  expect(filter).not.toHaveBeenCalled();
  expect(summary).not.toHaveBeenCalled();
  await user.click(opener);
  const dialog = await screen.findByRole("dialog", { name: "絞り込みの条件" });
  const any = within(dialog).getByRole("radio", { name: "いずれかを含む" });
  const all = within(dialog).getByRole("radio", { name: "すべて含む" });
  summary.mockClear();
  button.mockClear();
  act(() => {
    pending.resolve(true);
  });
  expect(
    (await within(dialog).findByRole("radio", { name: "すべて含む 0枚" })) ===
      all,
  ).toBe(true);
  expect(
    within(dialog).getByRole("radio", { name: "いずれかを含む 100枚" }) === any,
  ).toBe(true);
  expect(
    button.mock.calls.filter(([props]) => props["aria-pressed"] !== undefined),
  ).toHaveLength(0);
  expect(opener.textContent).toContain("公開中 100");
  summary.mockClear();
  expect(filter).toHaveBeenCalled();
  filter.mockClear();
  server.replyNext("admin/images/counts", () => ({
    output: {
      total: 100,
      untagged: 0,
      any: 100,
      all: 0,
      byStatus: [{ status: "published", count: 100 }],
      byTag: byTag.map((item) => ({ ...item })),
    },
  }));
  await act(async () => {
    await queryClient.invalidateQueries({ queryKey: IMAGE_COUNTS_KEY });
  });
  expect(filter).not.toHaveBeenCalled();
  server.replyNext("admin/images/counts", () => ({
    output: {
      total: 100,
      untagged: 0,
      any: 100,
      all: 1,
      byStatus: [{ status: "published", count: 100 }],
      byTag: byTag.map((item) => ({ ...item })),
    },
  }));
  await act(async () => {
    await queryClient.invalidateQueries({ queryKey: IMAGE_COUNTS_KEY });
  });
  await within(dialog).findByRole("radio", { name: "すべて含む 1枚" });
  expect(summary).not.toHaveBeenCalled();
  expect(opener.textContent).toBe(
    "絞り込みの条件公開中 100いずれかのタグを含む",
  );
});
