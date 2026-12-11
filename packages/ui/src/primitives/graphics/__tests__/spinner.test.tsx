import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { Spinner } from "@analemma/ui/primitives/graphics";

afterEach(cleanup);

describe("Spinner", () => {
  test("label が無いときは装飾用として描き、progressbar を出さない", () => {
    render(<Spinner />);

    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  test("label を渡すと、その名前を付けた progressbar として伝える", () => {
    render(<Spinner label="処理中" />);

    expect(screen.getByRole("progressbar", { name: "処理中" })).toBeDefined();
  });
});
