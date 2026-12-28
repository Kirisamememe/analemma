import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, mock, test } from "bun:test";

import { submitByEnter } from "@/testing/forms/submit-by-enter";

afterEach(cleanup);

test("フォームの外にある、そのフォームの送信のボタンだけを押し、無ければ何もしない", () => {
  const sent = mock<(id: string) => void>();

  const form = (id: string) => (
    <form
      id={id}
      onSubmit={(event) => {
        event.preventDefault();
        sent(id);
      }}
    >
      <input aria-label={id} />
    </form>
  );

  const forms = (
    <>
      {form("page")}
      {form("other")}
    </>
  );

  const { rerender } = render(
    <>
      <button form="other" type="submit">
        ほか
      </button>
      <button form="page" type="submit">
        保存
      </button>
      {forms}
    </>,
  );

  const input = screen.getByRole<HTMLInputElement>("textbox", { name: "page" });

  submitByEnter(input);
  expect(sent.mock.calls).toEqual([["page"]]);

  rerender(
    <>
      <button form="page" type="button">
        保存
      </button>
      {forms}
    </>,
  );
  submitByEnter(input);
  expect(sent).toHaveBeenCalledTimes(1);
});
