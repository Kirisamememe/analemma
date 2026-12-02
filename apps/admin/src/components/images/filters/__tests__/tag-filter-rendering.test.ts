import { act, cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import * as buttons from "@analemma/ui/primitives/button";
import * as badges from "@analemma/ui/primitives/graphics/count-badge";

import * as conditions from "../filter-conditions";

import * as statuses from "@/components/images/ui/image-status-counts";
import * as choices from "@/components/images/ui/tags/library-choices";
import * as radios from "@/components/images/ui/tags/library-radio";
import * as tagChoices from "@/components/images/ui/tags/tag-choice";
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

test("タグを選んでも、ほかのタグと並べ替えを描き直さず、並べ替えても状態別の枚数を描き直さない", async () => {
  using button = spyOn(buttons, "Button");
  using chip = spyOn(tagChoices, "TagChoice");
  using group = spyOn(choices, "LibraryChoices");
  using counts = spyOn(statuses, "ImageStatusCounts");
  const server = createImageRoutes(library);
  renderApp({ path: "/images", routes: server.routes });
  const user = userEvent.setup();
  const other = await screen.findByRole("button", { name: "月" });
  const order = screen.getByRole("radio", { name: "タイトル順" });

  const otherButtons = () =>
    button.mock.calls.filter(([props]) => props["aria-label"] === "月").length;

  const orderGroups = () =>
    group.mock.calls.filter(([props]) => props.variant === "order").length;

  const otherChips = () =>
    chip.mock.calls.filter(([props]) => props.name === "月").length;

  const renders = () => [otherButtons(), orderGroups(), otherChips()] as const;
  const initial = renders();
  expect(initial.every((count) => count > 0)).toBe(true);

  await user.click(screen.getByRole("button", { name: "海" }));
  await screen.findByRole("button", { name: "海", pressed: true });
  await screen.findByText("2", { selector: "dd" });
  expect(screen.getByRole("button", { name: "月" })).toBe(other);
  expect(renders()).toEqual(initial);
  expect(counts).toHaveBeenCalled();
  counts.mockClear();
  await user.click(order);
  await screen.findByRole("radio", { name: "タイトル順", checked: true });
  expect(counts).not.toHaveBeenCalled();
  expect(otherButtons()).toBe(initial[0]);
});

test("一致条件を切り替えても、両方の枚数と選択済みのタグを保ち、絞り込む画像だけを取り直す", async () => {
  using badge = spyOn(badges, "CountBadge");
  using button = spyOn(buttons, "Button");
  const server = createImageRoutes(library);
  const tags = encodeURIComponent(JSON.stringify([sea.id, sky.id]));

  const { calls } = renderApp({
    path: `/images?tags=${tags}`,
    routes: server.routes,
  });

  const user = userEvent.setup();

  const any = await screen.findByRole("radio", {
    name: "いずれかを含む",
    description: "2枚",
    checked: true,
  });

  const all = screen.getByRole("radio", {
    name: "すべて含む",
    description: "1枚",
  });

  const ids = new Set(
    [any, all].map((element) => element.getAttribute("aria-describedby")),
  );

  const matches = () =>
    badge.mock.calls.filter(([props]) => ids.has(props.id)).length;

  const chips = () =>
    button.mock.calls.filter(([props]) => props["aria-pressed"] !== undefined)
      .length;

  const countRequests = () =>
    calls.filter((path) => path === "admin/images/counts").length;

  const before = [matches(), chips(), countRequests()];
  expect(before.every((count) => count > 0)).toBe(true);

  await user.click(all);
  await screen.findByRole("radio", { name: "すべて含む", checked: true });
  await screen.findByRole("link", { name: /水平線$/v });
  expect(screen.queryByRole("link", { name: /波$/v })).toBeNull();
  expect(
    screen.getByRole("radio", { name: "いずれかを含む", description: "2枚" }),
  ).toBe(any);
  expect(
    screen.getByRole("radio", { name: "すべて含む", description: "1枚" }),
  ).toBe(all);
  expect(document.activeElement).toBe(all);
  expect([matches(), chips(), countRequests()]).toEqual(before);
});

test("タグを加えて集計を待つ間も一致条件のラベルを保ち、新しい枚数が届いたときだけ表示する", async () => {
  using matchGroup = spyOn(choices, "LibraryChoices");
  using radio = spyOn(radios, "LibraryRadio");
  using conditionsRow = spyOn(conditions, "FilterConditions");
  using button = spyOn(buttons, "Button");
  using badge = spyOn(badges, "CountBadge");

  const images = [
    ...library.images.slice(0, 2),
    ...Array.from({ length: 27 }, () => ({ tags: [sea] })),
    ...Array.from({ length: 71 }, () => ({ tags: [moon] })),
  ];

  const server = createImageRoutes({ tags: library.tags, images });
  const tags = encodeURIComponent(JSON.stringify([sea.id, sky.id]));

  const { queryClient } = renderApp({
    path: `/images?tags=${tags}`,
    routes: server.routes,
  });

  const user = userEvent.setup();

  const all = await screen.findByRole("radio", {
    name: "すべて含む",
    description: "1枚",
  });

  const any = screen.getByRole("radio", {
    name: "いずれかを含む",
    description: "29枚",
  });

  const matchControls = () => [
    conditionsRow.mock.calls.length,
    matchGroup.mock.calls.filter(([props]) => props.variant === "match").length,
    radio.mock.calls.filter(([props]) => props.variant === "match").length,
  ];

  const before = matchControls();
  expect(before.every((count) => count > 0)).toBe(true);

  const group = within(
    screen.getByRole("group", { name: "タグの絞り込み条件" }),
  );

  const allName = group.getByText("すべて含む");
  const allCount = group.getByText("1");
  const desc = all.getAttribute("aria-describedby") ?? "";
  const pending = Promise.withResolvers<boolean>();
  server.replyNext("admin/images/counts", async () => {
    await pending.promise;
    return {
      output: { total: 100, untagged: 0, any: 100, all: 0, byStatus: [] },
    };
  });
  await user.click(screen.getByRole("button", { name: "月" }));
  await screen.findByRole("button", { name: "月", pressed: true });
  expect(
    screen.getByRole("radio", { name: "すべて含む", description: "" }),
  ).toBe(all);
  expect(
    screen.getByRole("radio", { name: "いずれかを含む", description: "" }),
  ).toBe(any);
  expect(matchControls()).toEqual(before);
  expect(
    badge.mock.calls.some(
      ([props]) =>
        props.id === desc && props.count === undefined && props.maximum === 100,
    ),
  ).toBe(true);
  expect(group.getAllByText("–")).toContain(allCount);
  expect(group.getByText("すべて含む")).toBe(allName);
  button.mockClear();
  act(() => {
    pending.resolve(true);
  });
  expect(
    await screen.findByRole("radio", {
      name: "すべて含む",
      description: "0枚",
    }),
  ).toBe(all);
  expect(
    screen.getByRole("radio", { name: "いずれかを含む", description: "100枚" }),
  ).toBe(any);
  expect(
    button.mock.calls.filter(([props]) => props["aria-pressed"] !== undefined),
  ).toHaveLength(0);
  expect(group.getByText("0")).toBe(allCount);
  expect(group.getByText("すべて含む")).toBe(allName);
  expect(matchControls()).toEqual(before);
  badge.mockClear();
  server.replyNext("admin/images/counts", () => ({
    output: { total: 100, untagged: 0, any: 100, all: 1, byStatus: [] },
  }));
  await act(async () => {
    await queryClient.invalidateQueries({ queryKey: IMAGE_COUNTS_KEY });
  });
  await screen.findByRole("radio", { name: "すべて含む", description: "1枚" });
  expect(new Set(badge.mock.calls.map(([props]) => props.id))).toEqual(
    new Set([desc]),
  );
  expect(matchControls()).toEqual(before);
  await user.click(screen.getByRole("button", { name: "月" }));
  await screen.findByRole("radio", { name: "すべて含む", description: "1枚" });
  expect(matchControls()).toEqual(before);
});
