import { render } from "@testing-library/react";
import { describe, expect, test } from "bun:test";
import { createRef } from "react";

import { Stack } from "../stack";

describe("Stack", () => {
  test("既定の div 要素に ref が渡ること", () => {
    const ref = createRef<HTMLDivElement>();

    render(<Stack ref={ref}>中身</Stack>);

    expect(ref.current?.tagName).toBe("DIV");
  });

  test("as で指定した ul 要素に ref が渡ること", () => {
    const ref = createRef<HTMLUListElement>();

    render(
      <Stack as="ul" ref={ref}>
        <li>項目</li>
      </Stack>,
    );

    expect(ref.current?.tagName).toBe("UL");
  });
});
