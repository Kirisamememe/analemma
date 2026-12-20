import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, spyOn, test } from "bun:test";

import { TagRail } from "../tag-rail";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

test.each([
  { width: 240, overflow: false },
  { width: 180, overflow: true },
])(
  "幅 $width px で収まらないタグは展開か三点ボタンから選べる",
  async ({ width, overflow }) => {
    using rect = spyOn(
      HTMLElement.prototype,
      "getBoundingClientRect",
    ).mockImplementation(function (this: HTMLElement) {
      if (this.tagName === "SPAN") return new DOMRect(0, 0, 110, 32);

      if (this.getAttribute("aria-label") === "タグで絞り込み") {
        return new DOMRect(0, 0, width, 32);
      }

      return new DOMRect(0, 0, 64, 32);
    });
    const user = userEvent.setup();
    renderWithI18n(
      <TagRail
        expandLabel="タグをすべて表示"
        collapseLabel="タグを折りたたむ"
        moreLabel="その他のタグ"
        title="タグで絞り込み"
        options="タグ一覧"
        chips={[
          <button type="button" key="first">
            最初のタグ
          </button>,
          <button type="button" key="last">
            最後のタグ
          </button>,
        ]}
      />,
    );
    expect(screen.getByRole("button", { name: "最初のタグ" })).toBeDefined();
    expect(Boolean(screen.queryByRole("button", { name: "最後のタグ" }))).toBe(
      !overflow,
    );
    expect(
      Boolean(screen.queryByRole("button", { name: "その他のタグ" })),
    ).toBe(overflow);

    if (!overflow) {
      expect(
        screen.queryByRole("button", { name: "タグをすべて表示" }),
      ).toBeNull();

      return;
    }

    const expand = screen.getByRole("button", {
      name: "タグをすべて表示",
      expanded: false,
    });

    await user.click(expand);
    expect(screen.getByRole("button", { name: "最後のタグ" })).toBeDefined();

    const close = screen.getByRole("button", {
      name: "タグを折りたたむ",
      expanded: true,
    });

    expect(close.getAttribute("aria-controls")).toBe(
      screen.getByRole("group", { name: "その他のタグ" }).id,
    );
    await user.click(close);
    expect(screen.queryByRole("button", { name: "最後のタグ" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "その他のタグ" }));
    expect(
      await screen.findByRole("dialog", { name: "タグで絞り込み" }),
    ).toBeDefined();
  },
);
