import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, mock, test } from "bun:test";
import { createRef } from "react";

import { Button } from "../button";
import { FileTrigger } from "../file-trigger";
import { InertScope } from "../inert-scope";
import { RefAnchor } from "../ref-anchor";

describe("DOM の境界部品", () => {
  afterEach(cleanup);

  test("InertScope は inert を配下の境界へ渡すこと", () => {
    const { container } = render(
      <InertScope inert>
        <span>中身</span>
      </InertScope>,
    );

    expect(container.firstElementChild?.hasAttribute("inert")).toBe(true);
  });

  test("RefAnchor は非表示の span 要素へ ref を渡すこと", () => {
    const ref = createRef<HTMLSpanElement>();

    render(<RefAnchor ref={ref} />);

    expect(ref.current?.tagName).toBe("SPAN");
    expect(ref.current?.hidden).toBe(true);
    expect(ref.current?.getAttribute("aria-hidden")).toBe("true");
  });

  test("FileTrigger はボタン押下でファイル選択を開き、同じファイルの再選択も受け取ること", async () => {
    const onSelect = mock<(files: readonly File[]) => void>();
    const user = userEvent.setup();

    const { container } = render(
      <FileTrigger
        acceptedFileTypes={["image/png", "image/jpeg"]}
        allowsMultiple
        onSelect={onSelect}
      >
        <Button>ファイルを選ぶ</Button>
      </FileTrigger>,
    );

    const opened = Promise.withResolvers<HTMLInputElement>();

    container.addEventListener(
      "click",
      (event) => {
        if (event.target instanceof HTMLInputElement) {
          opened.resolve(event.target);
        }
      },
      { capture: true },
    );

    await user.click(screen.getByRole("button", { name: "ファイルを選ぶ" }));

    const input = await opened.promise;
    const file = new File(["a"], "a.png", { type: "image/png" });

    await user.upload(input, file);
    await user.upload(input, file);
    expect(onSelect.mock.calls).toEqual([[[file]], [[file]]]);
  });
});
