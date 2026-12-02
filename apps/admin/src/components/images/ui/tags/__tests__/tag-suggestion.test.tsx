import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { TagSuggestion } from "../tag-suggestion";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

test("タグの候補を名前で選び、使用枚数を説明として読める", () => {
  renderWithI18n(
    <TagSuggestion id="sea" name="海" detail="12枚" onPick={() => undefined} />,
  );
  expect(
    screen.getByRole("button", { name: "海", description: "12枚" }),
  ).toBeTruthy();
});
