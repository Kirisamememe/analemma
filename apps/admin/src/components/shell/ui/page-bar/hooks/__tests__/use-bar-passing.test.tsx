import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, mock, spyOn, test } from "bun:test";
import type { ReactNode } from "react";

import { useBarPassing } from "@/components/shell/ui/page-bar/hooks/use-bar-passing";
import { PageBarContext } from "@/components/shell/ui/page-bar/page-bar-context";

afterEach(cleanup);

const Target = (): ReactNode => <div ref={useBarPassing()}>紹介</div>;

const placeBottom = (element: HTMLElement, bottom: number) =>
  spyOn(element, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 0, bottom),
  );

test("見出しが上部のバーの下に完全に隠れると「隠れた」、戻ると「見えている」と通知し、見出しが unmount されると「見えている」に戻して監視を終える", () => {
  const bar = document.createElement("div");
  const setIsHeadingPast = mock<(isPast: boolean) => void>();
  placeBottom(bar, 48);

  const { unmount } = render(
    <PageBarContext
      value={{
        bar: { current: bar },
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

  const heading = screen.getByText("紹介");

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
