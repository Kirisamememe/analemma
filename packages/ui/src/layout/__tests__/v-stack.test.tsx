import { render } from "@testing-library/react";
import { describe, expect, test } from "bun:test";
import { createRef } from "react";

import { VStack } from "../v-stack";

describe("VStack", () => {
  test("既定の div 要素に ref が渡ること", () => {
    const ref = createRef<HTMLDivElement>();

    render(<VStack ref={ref}>中身</VStack>);

    expect(ref.current?.tagName).toBe("DIV");
  });

  test("as で指定した ul 要素に ref が渡ること", () => {
    const ref = createRef<HTMLUListElement>();

    render(
      <VStack as="ul" ref={ref}>
        <li>項目</li>
      </VStack>,
    );

    expect(ref.current?.tagName).toBe("UL");
  });
});
