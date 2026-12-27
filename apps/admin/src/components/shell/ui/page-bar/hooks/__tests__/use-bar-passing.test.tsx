import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, mock, spyOn, test } from "bun:test";
import type { ReactNode } from "react";

import { useBarPassing } from "@/components/shell/ui/page-bar/hooks/use-bar-passing";
import { PageBarContext } from "@/components/shell/ui/page-bar/page-bar-context";

afterEach(cleanup);

const Target = (): ReactNode => <h1 ref={useBarPassing()}>紹介</h1>;

const placeBottom = (element: HTMLElement, bottom: number) =>
  spyOn(element, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 0, bottom),
  );

test("見出しの下の端が帯の下の端より上へ出たら隠れたと知らせ、戻ると見えていると知らせ、見出しが消えたら、見えている状態に戻して知らせるのをやめる", () => {
  const bar = document.createElement("div");
  const setIsHeadingPast = mock<(isPast: boolean) => void>();
  placeBottom(bar, 48);

  const { unmount } = render(
    <PageBarContext
      value={{
        bar,
        titleSlot: null,
        actionsSlot: null,
        isHeadingPast: false,
        setTitleSlot: () => undefined,
        setIsHeadingPast,
      }}
    >
      <Target />
    </PageBarContext>,
  );

  const heading = screen.getByRole("heading", { name: "紹介" });

  const scrollTo = (bottom: number) => {
    placeBottom(heading, bottom);
    window.dispatchEvent(new Event("scroll"));
  };

  scrollTo(48);
  expect(setIsHeadingPast).toHaveBeenLastCalledWith(false);
  scrollTo(47);
  expect(setIsHeadingPast).toHaveBeenLastCalledWith(true);
  scrollTo(60);
  expect(setIsHeadingPast).toHaveBeenLastCalledWith(false);

  scrollTo(40);
  unmount();
  expect(setIsHeadingPast).toHaveBeenLastCalledWith(false);
  setIsHeadingPast.mockClear();
  scrollTo(20);
  expect(setIsHeadingPast).not.toHaveBeenCalled();
});
