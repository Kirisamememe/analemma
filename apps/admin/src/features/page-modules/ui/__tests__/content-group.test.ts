import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";

import { fieldDefinitions } from "@analemma/contract";

import { changeTitle } from "@/testing/forms/change-title";
import { pressSave } from "@/testing/forms/press-save";
import { kind, page } from "@/testing/page-module-samples";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);
test("要素のエラーを fieldset の説明にして、その fieldset に focus を移す。修正するとエラーを消し、見出しを押しても fieldset に focus を移さない。最後の要素を削除すると、追加のボタンに focus を移す", async () => {
  const fields = fieldDefinitions.parse([
    {
      type: "repeat",
      label: "行",
      key: "rows",
      fields: [{ type: "text", key: "name", label: "名前" }],
    },
  ]);

  renderApp({
    path: "/page-modules/" + page.id,
    routes: {
      "admin/session/get": () => ({ output: { expiresAt: page.createdAt } }),
      "admin/kinds/get": () => ({ output: { ...kind, fields } }),
      "admin/pageModules/get": () => ({
        output: { ...page, content: { rows: [{}] } },
      }),
      "admin/pageModules/update": () => ({
        error: "INVALID_CONTENT",
        data: {
          issues: [
            {
              path: ["rows", 0],
              code: "invalid_type",
              message: "Invalid input",
            },
          ],
        },
      }),
    },
  });
  await changeTitle();
  await pressSave();

  const row = await screen.findByRole("group", {
    name: "行 1",
    description: "入力してください",
  });

  await waitFor(() => {
    expect(document.activeElement).toBe(row);
  });
  const title = within(row).getByText("行 1");

  for (const name of ["行 1 を上へ", "行 1 を下へ", "行 1 を削除"]) {
    expect(within(row).getByRole("button", { name }).textContent).toBe("");
  }

  await userEvent.type(
    within(row).getByRole("textbox", { name: "名前" }),
    "記入",
  );
  expect(screen.queryByText("入力してください")).toBeNull();
  await userEvent.click(title);
  expect(document.activeElement).not.toBe(row);
  await userEvent.click(
    within(row).getByRole("button", { name: "行 1 を削除" }),
  );
  await waitFor(() => {
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "行を追加" }),
    );
  });
});
