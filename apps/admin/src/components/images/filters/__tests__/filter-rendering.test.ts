import { act, cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import * as bands from "@/components/images/filters/image-filters";
import * as tiles from "@/components/images/ui/image-tile";
import { createImageRoutes } from "@/testing/fake-routes/create-image-routes";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

test("タグの行幅を測り直し、Popover でタグを検索しても、画像タイルを再レンダリングしない", async () => {
  let width = 1800;
  using tile = spyOn(tiles, "ImageTile");
  using rect = spyOn(
    HTMLElement.prototype,
    "getBoundingClientRect",
  ).mockImplementation(function (this: HTMLElement) {
    if (this.getAttribute("aria-label") === "タグで絞り込み") {
      return new DOMRect(0, 0, width, 32);
    }

    return new DOMRect(0, 0, 70, 32);
  });
  let measure: (() => void) | undefined;
  const Observer = globalThis.ResizeObserver;
  globalThis.ResizeObserver = class extends Observer {
    constructor(callback: ResizeObserverCallback) {
      super(callback);
      const original = this.observe.bind(this);
      this.observe = (element, options) => {
        if (element.getAttribute("aria-label") === "タグで絞り込み") {
          measure = () => {
            callback([], this);
          };
        }

        original(element, options);
      };
    }
  };

  try {
    const tags = Array.from({ length: 9 }, (_, i) => ({
      name: `山${i}`,
      id: crypto.randomUUID(),
    }));

    const server = createImageRoutes({
      tags,
      images: [{ title: "山の朝", tags }],
    });

    renderApp({ path: "/images", routes: server.routes });
    await screen.findByRole("link", { name: /山の朝/v });
    await screen.findByRole("button", { name: "山8" });
    const before = tile.mock.calls.length;
    expect(before).toBeGreaterThan(0);
    act(() => {
      width = 200;
      measure?.();
    });
    const user = userEvent.setup();
    await user.click(
      await screen.findByRole("button", { name: "その他のタグ" }),
    );
    await user.type(
      await screen.findByRole("textbox", { name: "タグを検索" }),
      "山8",
    );
    expect(screen.getByRole("button", { name: "山8" })).toBeDefined();
    expect(tile.mock.calls.length).toBe(before);
  } finally {
    globalThis.ResizeObserver = Observer;
  }
});

test("続きを読んでも、絞り込みの帯を再レンダリングしない", async () => {
  using band = spyOn(bands, "ImageFilters");

  const server = createImageRoutes(
    Array.from({ length: 51 }, (_, i) => ({ title: `町 ${i + 1}` })),
  );

  renderApp({ path: "/images", routes: server.routes });
  const user = userEvent.setup();
  await screen.findByRole("button", { name: "すべて", description: "51枚" });
  const more = await screen.findByRole("button", { name: "さらに読み込む" });
  const before = band.mock.calls.length;
  expect(before).toBeGreaterThan(0);
  await user.click(more);
  await screen.findByRole("link", { name: /町 1$/v });
  expect(screen.queryByRole("button", { name: "さらに読み込む" })).toBeNull();
  expect(band.mock.calls.length).toBe(before);
});
