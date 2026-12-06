import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";

import { PageTransition } from "@/components/shell/ui/page-transition";

afterEach(cleanup);

describe("PageTransition", () => {
  test("画面を見分ける値が同じ間は中身の入力を残し、変わると中身を作り直す", async () => {
    const { rerender } = render(
      <PageTransition pageKey="/page-modules/a">
        <input aria-label="タイトル" />
      </PageTransition>,
    );

    await userEvent.type(screen.getByRole("textbox"), "紹介");

    rerender(
      <PageTransition pageKey="/page-modules/a">
        <input aria-label="タイトル" />
      </PageTransition>,
    );
    expect(screen.getByRole<HTMLInputElement>("textbox").value).toBe("紹介");

    rerender(
      <PageTransition pageKey="/page-modules/b">
        <input aria-label="タイトル" />
      </PageTransition>,
    );
    expect(screen.getByRole<HTMLInputElement>("textbox").value).toBe("");
  });
});
