import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, mock, test } from "bun:test";

import {
  FilterPopover,
  type StatusSelection,
  type TagMatchControl,
} from "../filter-popover";
import type { StatusCount } from "../logic/filter-popover";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

const STATUSES = [
  { status: "published", label: "Published", count: 4 },
  { status: "unpublished", label: "Unpublished", count: 1 },
] as const;

const WITH_EMPTY: readonly StatusCount<string>[] = [
  ...STATUSES,
  { status: "failed", label: "Failed", count: 0 },
];

const noop = () => undefined;
const countLabel = (count: number) => `${count}`;

type FilterOptions = {
  /** 状態ごとの件数。 */
  statuses?: readonly StatusCount<string>[];
  /** チェックしている状態。 */
  selected?: readonly string[];
  /** チェックを切り替えた後の状態を受け取る操作。 */
  onSelect?: (selected: string[]) => void;
  /** 状態で絞り込める一覧か。 */
  selectable?: boolean;
  /** タグの一致条件。 */
  tags?: TagMatchControl | undefined;
};

const openFilter = async ({
  statuses = WITH_EMPTY,
  selected = [],
  onSelect = noop,
  selectable = true,
  tags,
}: FilterOptions): Promise<HTMLElement> => {
  const selection: StatusSelection<string> | undefined = selectable
    ? { selected, onSelect }
    : undefined;

  renderWithI18n(
    <FilterPopover
      countLabel={countLabel}
      filtered={selected.length > 0}
      selection={selection}
      statuses={statuses}
      tags={tags}
      onClear={noop}
    />,
  );
  await userEvent.click(trigger());

  return screen.findByRole("dialog", { name: "Filter conditions" });
};

const trigger = (): HTMLElement =>
  screen.getByRole("button", { name: /^Filter conditions/v });

describe("FilterPopover", () => {
  test("絞り込んでいないときは、解除を押せない", async () => {
    const user = userEvent.setup();

    renderWithI18n(
      <FilterPopover
        countLabel={countLabel}
        filtered={false}
        selection={{ selected: [], onSelect: noop }}
        statuses={STATUSES}
        onClear={noop}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: /Filter conditions/v }),
    );

    expect(
      screen
        .getByRole("button", { name: "Clear filters" })
        .hasAttribute("disabled"),
    ).toBe(true);
  });

  test("絞り込みを解除すると、Popover を閉じて、開いたボタンに focus を戻す", async () => {
    const user = userEvent.setup();
    const clear = mock(noop);

    renderWithI18n(
      <FilterPopover
        countLabel={countLabel}
        filtered
        selection={{ selected: ["unpublished"], onSelect: noop }}
        statuses={STATUSES}
        onClear={clear}
      />,
    );

    const opener = trigger();

    await user.click(opener);
    await user.click(screen.getByRole("button", { name: "Clear filters" }));

    expect(clear).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
    expect(document.activeElement === opener).toBe(true);
  });

  test("解除する操作は Popover を閉じてから呼び、解除する側が Popover の外へ focus を移せる", async () => {
    const user = userEvent.setup();

    const clear = mock(() => {
      screen.getByRole("button", { name: "Outside" }).focus();
    });

    renderWithI18n(
      <>
        <button type="button">Outside</button>
        <FilterPopover
          countLabel={countLabel}
          filtered
          statuses={STATUSES}
          onClear={clear}
        />
      </>,
    );

    await user.click(trigger());
    await user.click(screen.getByRole("button", { name: "Clear filters" }));

    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });

    expect(clear).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement?.textContent).toBe("Outside");
  });

  test("チェックしている状態だけ、ボタンの読み上げに絞り込み中を添える", () => {
    renderWithI18n(
      <FilterPopover
        countLabel={countLabel}
        filtered
        selection={{ selected: ["published"], onSelect: noop }}
        statuses={STATUSES}
        onClear={noop}
      />,
    );

    expect(trigger().textContent).toBe(
      "Filter conditionsPublished 4 SelectedUnpublished 1",
    );
  });

  test("1件も無く、チェックしていない状態は、ボタンにも Popover にも出さない", async () => {
    const dialog = await openFilter({});

    expect(trigger().textContent).toBe(
      "Filter conditionsPublished 4Unpublished 1",
    );
    expect(within(dialog).getAllByRole("checkbox")).toEqual([
      within(dialog).getByRole("checkbox", { name: "Published 4" }),
      within(dialog).getByRole("checkbox", { name: "Unpublished 1" }),
    ]);
  });

  test("1件も無くても、チェックしている状態は出し、外せるようにする", async () => {
    const onSelect = mock((_selected: string[]) => {});
    const dialog = await openFilter({ selected: ["failed"], onSelect });

    await userEvent.click(
      within(dialog).getByRole("checkbox", { name: "Failed 0", checked: true }),
    );

    expect(onSelect.mock.calls).toEqual([[[]]]);
  });

  test("チェックを足すと、選んだ順でなく、状態を並べた順で渡す", async () => {
    const onSelect = mock((_selected: string[]) => {});
    const dialog = await openFilter({ selected: ["unpublished"], onSelect });

    await userEvent.click(
      within(dialog).getByRole("checkbox", { name: "Published 4" }),
    );

    expect(onSelect.mock.calls).toEqual([[["published", "unpublished"]]]);
  });

  test("出す状態が1つも無いときは、状態の一覧を出さない", async () => {
    const dialog = await openFilter({
      statuses: [{ status: "failed", label: "Failed", count: 0 }],
    });

    expect(within(dialog).queryByRole("group", { name: "Status" })).toBeNull();
    expect(
      within(dialog).getByRole("button", { name: "Clear filters" }),
    ).toBeDefined();
  });

  test("状態で絞り込めない一覧では、Popover にチェックボックスを出さず、状態ごとの件数の内訳だけを出す", async () => {
    const dialog = await openFilter({ selectable: false });

    expect(trigger().textContent).toBe(
      "Filter conditionsPublished 4Unpublished 1",
    );
    expect(within(dialog).queryByRole("group", { name: "Status" })).toBeNull();
    expect(within(dialog).getByText("Published")).toBeDefined();
    expect(within(dialog).getByText("4")).toBeDefined();
    expect(within(dialog).getByText("Unpublished")).toBeDefined();
    expect(within(dialog).getByText("1")).toBeDefined();
    expect(within(dialog).queryByText("Failed")).toBeNull();
    expect(
      within(dialog).getByRole("button", { name: "Clear filters" }),
    ).toBeDefined();
  });

  test("タグを2つ以上選んでいないときは、一致条件をボタンにも Popover にも出さない", async () => {
    const dialog = await openFilter({});

    expect(trigger().textContent).not.toContain("tags");
    expect(
      within(dialog).queryByRole("radiogroup", { name: "Tag matching" }),
    ).toBeNull();
  });

  test("一致条件は、選んだ条件をボタンに並べ、数え終えた件数だけを添え、選び直すと渡す", async () => {
    const onMatch = mock((_match: "any" | "all") => {});

    const dialog = await openFilter({
      tags: { match: "all", onMatch, counts: { any: 0 } },
    });

    expect(trigger().textContent).toContain("All of the tags");
    expect(
      within(dialog).getByRole("radio", { name: "Match all", checked: true }),
    ).toBeDefined();

    await userEvent.click(
      within(dialog).getByRole("radio", { name: "Match any 0" }),
    );

    expect(onMatch.mock.calls).toEqual([["any"]]);
  });
});
