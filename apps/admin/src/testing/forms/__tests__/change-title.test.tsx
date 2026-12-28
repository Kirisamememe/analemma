import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { changeTitle } from "@/testing/forms/change-title";

afterEach(cleanup);

test("タイトルの欄だけを変える", async () => {
  render(
    <>
      <input aria-label="slug" defaultValue="about" />
      <input aria-label="タイトル" defaultValue="紹介" />
    </>,
  );
  await changeTitle();
  expect(
    screen.getAllByRole<HTMLInputElement>("textbox").map(({ value }) => value),
  ).toEqual(["about", "紹介!"]);
});
