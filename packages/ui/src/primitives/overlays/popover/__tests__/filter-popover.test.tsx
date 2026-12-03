import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, mock, test } from "bun:test";
import type { ReactNode } from "react";

import { FilterPopover } from "@analemma/ui/primitives/overlays/popover/filter-popover";
import type { FilterSummaryItem } from "@analemma/ui/primitives/overlays/popover/filter-summary";
import { PopoverAction } from "@analemma/ui/primitives/overlays/popover/popover-action";
import { PopoverSection } from "@analemma/ui/primitives/overlays/popover/popover-section";

afterEach(cleanup);

const SUMMARY: readonly FilterSummaryItem[] = [
  { id: "published", label: "公開", detail: "12", active: true },
  { id: "scheduled", label: "予約", detail: "0" },
  { id: "match", label: "すべてに一致" },
];

type OpenState = {
  /** 呼び出し元が決める、開いているか。 */
  isOpen?: boolean;
  /** 開閉が変わるときに呼ぶ関数。 */
  onOpenChange?: (isOpen: boolean) => void;
};

const popover = (children: ReactNode, state: OpenState = {}) => (
  <FilterPopover
    isOpen={state.isOpen}
    label="絞り込みの条件"
    summary={SUMMARY}
    onOpenChange={state.onOpenChange}
  >
    {children}
  </FilterPopover>
);

const trigger = (): HTMLElement =>
  screen.getByRole("button", { name: /^絞り込みの条件/v });

describe("FilterPopover", () => {
  test("ボタンは、名前の後ろに今の条件と補足を並べる。補足の無い条件は名前だけを出す", () => {
    render(popover(null));

    expect(trigger().textContent).toBe(
      "絞り込みの条件公開 12予約 0すべてに一致",
    );
  });

  test("絞り込みに使っている条件にだけ、読み上げの文言を添える", () => {
    render(
      <FilterPopover
        activeLabel="絞り込み中"
        label="絞り込みの条件"
        summary={SUMMARY}
      >
        {null}
      </FilterPopover>,
    );

    expect(trigger().textContent).toBe(
      "絞り込みの条件公開 12 絞り込み中予約 0すべてに一致",
    );
  });

  test("ボタンを押すと、見出しを付けたまとまりと操作を並べた Popover を開く", async () => {
    const onShowPublished = mock(() => {});
    const onClear = mock(() => {});
    render(
      popover(
        <>
          <PopoverSection heading="状態">
            <PopoverAction icon="globe" onPress={onShowPublished}>
              公開だけ
            </PopoverAction>
          </PopoverSection>
          <PopoverSection separated>
            <PopoverAction icon="funnel-x" isDisabled onPress={onClear}>
              解除
            </PopoverAction>
          </PopoverSection>
        </>,
      ),
    );

    await userEvent.click(trigger());

    const dialog = await screen.findByRole("dialog", {
      name: "絞り込みの条件",
    });

    await userEvent.click(within(dialog).getByRole("button", { name: "解除" }));
    await userEvent.click(
      within(dialog).getByRole("button", { name: "公開だけ" }),
    );

    expect(within(dialog).getByText("状態")).toBeDefined();
    expect(onClear).not.toHaveBeenCalled();
    expect(onShowPublished).toHaveBeenCalledTimes(1);
  });

  test("開閉を呼び出し元が決めるときは、開け閉めを関数で伝え、渡された開閉で描く", async () => {
    const onOpenChange = mock((_isOpen: boolean) => {});
    render(popover(null, { isOpen: false, onOpenChange }));

    await userEvent.click(trigger());

    expect(onOpenChange.mock.calls).toEqual([[true]]);
    expect(screen.queryByRole("dialog")).toBeNull();

    cleanup();
    render(popover(null, { isOpen: true, onOpenChange }));
    await screen.findByRole("dialog", { name: "絞り込みの条件" });
    await userEvent.keyboard("{Escape}");

    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });
});
