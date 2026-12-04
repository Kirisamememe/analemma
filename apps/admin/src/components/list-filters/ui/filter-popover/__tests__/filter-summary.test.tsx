import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, expect, spyOn, test } from "bun:test";

import { FilterSummary } from "../filter-summary";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

const published = { id: "published", label: "公開中", detail: "10" };
const processing = { id: "processing", label: "変換中", detail: "1" };

test("状態が現れる途中で件数が変わっても、幅を広げ直さずに新しい件数を表示する", async () => {
  using bounds = spyOn(HTMLElement.prototype, "getBoundingClientRect");
  bounds.mockReturnValue(new DOMRect(0, 0, 64, 16));

  using animate = spyOn(HTMLElement.prototype, "animate");

  const { rerender } = renderWithI18n(
    <FilterSummary activeLabel="絞り込み中" items={[published]} />,
  );

  const summary = (detail: string) => (
    <FilterSummary
      activeLabel="絞り込み中"
      items={[{ ...published, detail }, processing]}
    />
  );

  rerender(summary("15"));

  const animations = animate.mock.results.flatMap(({ value }) =>
    value instanceof Animation ? [value] : [],
  );

  expect(animations.length).toBeGreaterThan(0);
  animate.mockClear();
  rerender(summary("19"));
  expect(screen.getByText("19")).toBeDefined();
  expect(animate).not.toHaveBeenCalled();
  expect(
    animations.every((animation) => animation.playState === "running"),
  ).toBe(true);
  await act(async () => {
    for (const animation of animations) animation.finish();

    await Promise.all(animations.map((animation) => animation.finished));
  });
  expect(screen.getByText("変換中")).toBeDefined();
});
