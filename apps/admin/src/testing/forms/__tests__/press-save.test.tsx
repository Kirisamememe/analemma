import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, mock, test } from "bun:test";
import { type ReactNode, useState } from "react";

import { pressSave } from "@/testing/forms/press-save";

afterEach(cleanup);

const saved = mock<(title: string) => void>();

const Editor = (): ReactNode => {
  const [title, setTitle] = useState("紹介");

  return (
    <>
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

test("変更が無ければタイトルを変えてから押し、あればそのまま押す", async () => {
  render(<Editor />);
  await pressSave();
  expect(saved).toHaveBeenLastCalledWith("紹介!");

  await pressSave();
  expect(screen.getByRole<HTMLInputElement>("textbox").value).toBe("紹介!");
  expect(saved).toHaveBeenCalledTimes(2);
});
