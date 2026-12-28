import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, mock, test } from "bun:test";
import { type ReactNode, useState } from "react";

import { changeTitle } from "@/testing/forms/change-title";
import { pressSave } from "@/testing/forms/press-save";

afterEach(cleanup);

const saved = mock<(title: string) => void>();

const Editor = (): ReactNode => {
  const [title, setTitle] = useState("紹介");

  return (
    <>
      <button type="button">選び直す</button>
      <input
        aria-label="タイトル"
        onChange={(event) => {
          setTitle(event.currentTarget.value);
        }}
        value={title}
      />
      <button
        disabled={title === "紹介"}
        onClick={() => {
          saved(title);
        }}
        type="button"
      >
        保存
      </button>
    </>
  );
};

test("保存のボタンを押せないときは、変更を足さずに失敗し、変えた後は押す", async () => {
  render(<Editor />);

  const refused = await pressSave().catch((error: unknown) => error);

  expect(refused).toBeInstanceOf(Error);

  await changeTitle();
  await pressSave();
  expect(saved.mock.calls).toEqual([["紹介!"]]);
});
