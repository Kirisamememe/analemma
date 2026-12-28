import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";
import type { ReactNode } from "react";

import { Pressable } from "@analemma/ui/primitives/button";
import {
  Select,
  SelectRoot,
  SelectValue,
} from "@analemma/ui/primitives/form-fields";
import {
  type ListBoxOption,
  ListBoxPopover,
} from "@analemma/ui/primitives/overlays";

afterEach(cleanup);

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "ja", label: "日本語" },
  { value: "zh-Hans", label: "简体中文" },
] as const satisfies readonly ListBoxOption[];

const openList = async (): Promise<HTMLElement> => {
  await userEvent.click(screen.getByRole("button", { name: /言語/v }));

  return screen.findByRole("listbox", { name: "言語" });
};

/** 見本の Select に渡す値。 */
type ComposedSelectProps = {
  /** Popover を Select 要素の内側に描くか。 */
  containPortal?: boolean;
  /** 無効にするか。 */
  isDisabled?: boolean;
};

const ComposedSelect = ({
  containPortal = false,
  isDisabled = false,
}: ComposedSelectProps): ReactNode => (
  <SelectRoot
    aria-label="言語"
    containPortal={containPortal}
    isDisabled={isDisabled}
    isRequired
    value="ja"
  >
    <Pressable>
      <SelectValue>日本語</SelectValue>
    </Pressable>
    <ListBoxPopover heading="言語" options={LANGUAGES} placement="top" />
  </SelectRoot>
);

describe("ListBoxPopover", () => {
  test("選んでいる選択肢だけを、選んだ状態として伝える", async () => {
    render(
      <Select
        noneLabel="選択なし"
        placeholder="選択してください"
        label="言語"
        name="language"
        options={LANGUAGES}
        requiredLabel="必須"
        value="ja"
      />,
    );

    const list = await openList();

    expect(
      within(list)
        .getAllByRole("option", { selected: true })
        .map((option) => option.textContent),
    ).toEqual(["日本語"]);
  });

  test("containPortal を渡すと一覧を Select の内側に描く", async () => {
    const { container } = render(<ComposedSelect containPortal />);

    const list = await openList();

    expect(container.contains(list)).toBe(true);
  });

  test("SelectRoot を無効にすると、Pressable のトリガーも無効になり一覧を開かない", async () => {
    render(<ComposedSelect isDisabled />);

    const trigger = screen.getByRole("button", { name: /言語/v });

    expect(trigger.hasAttribute("disabled")).toBe(true);
    await userEvent.click(trigger);
    expect(screen.queryByRole("listbox")).toBeNull();
  });
});
