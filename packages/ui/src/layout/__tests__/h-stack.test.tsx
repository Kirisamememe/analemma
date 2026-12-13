import { render } from "@testing-library/react";
import { describe, expect, test } from "bun:test";
import { createRef } from "react";

import { HStack } from "../h-stack";

describe("HStack", () => {
  test("既定の div 要素に ref が渡ること", () => {
    const ref = createRef<HTMLDivElement>();

    render(<HStack ref={ref}>中身</HStack>);

    expect(ref.current?.tagName).toBe("DIV");
  });

  test("as で指定した ul・li・article・section 要素に ref が渡ること", () => {
    const ulRef = createRef<HTMLUListElement>();
    const liRef = createRef<HTMLLIElement>();
    const articleRef = createRef<HTMLElement>();
    const sectionRef = createRef<HTMLElement>();

    render(
      <>
        <HStack as="ul" ref={ulRef}>
          <HStack as="li" ref={liRef}>
            項目
          </HStack>
        </HStack>
        <HStack as="article" ref={articleRef}>
          記事
        </HStack>
        <HStack as="section" ref={sectionRef}>
          節
        </HStack>
      </>,
    );

    expect(ulRef.current?.tagName).toBe("UL");
    expect(liRef.current?.tagName).toBe("LI");
    expect(articleRef.current?.tagName).toBe("ARTICLE");
    expect(sectionRef.current?.tagName).toBe("SECTION");
  });
});
