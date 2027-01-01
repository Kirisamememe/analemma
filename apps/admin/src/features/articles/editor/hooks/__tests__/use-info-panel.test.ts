import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, mock, spyOn, test } from "bun:test";

import { useInfoPanel } from "../use-info-panel";

import * as displays from "@/components/shell/ui/hooks/use-is-displayed";

afterEach(() => {
  mock.restore();
});

/** 幅を変えられる画面で、記事情報の欄の開け閉めを使う。 */
const setUp = (isWide: boolean) => {
  const display = spyOn(displays, "useIsDisplayed");

  const resize = (isDisplayed: boolean) => {
    display.mockReturnValue({ attach: () => undefined, isDisplayed });
  };

  resize(isWide);

  const { result, rerender } = renderHook(() => useInfoPanel());

  return {
    isOpen: () => result.current.isOpen,
    setIsOpen: (isOpen: boolean) => {
      act(() => {
        result.current.setIsOpen(isOpen);
      });
    },
    resize: (next: boolean) => {
      resize(next);
      rerender();
    },
  };
};

describe("useInfoPanel", () => {
  test("広い幅では開いた状態から、狭い幅では閉じた状態から始める", () => {
    expect(setUp(true).isOpen()).toBe(true);
    expect(setUp(false).isOpen()).toBe(false);
  });

  test("欄を開いたまま幅を狭めても、シートで本文を覆わない", () => {
    const panel = setUp(true);

    panel.resize(false);

    expect(panel.isOpen()).toBe(false);
  });

  test("広い幅で閉じた欄は、幅を狭めてシートを開け閉めした後に広げても、閉じたままにする", () => {
    const panel = setUp(true);

    panel.setIsOpen(false);
    panel.resize(false);
    panel.setIsOpen(true);
    expect(panel.isOpen()).toBe(true);
    panel.setIsOpen(false);
    panel.resize(true);

    expect(panel.isOpen()).toBe(false);
  });
});
