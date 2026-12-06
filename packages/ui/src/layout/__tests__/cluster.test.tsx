import { render } from "@testing-library/react";
import { describe, expect, test } from "bun:test";
import { createRef } from "react";

import { Cluster } from "../cluster";

describe("Cluster", () => {
  test("既定の div 要素に ref が渡ること", () => {
    const ref = createRef<HTMLDivElement>();

    render(<Cluster ref={ref}>中身</Cluster>);

    expect(ref.current?.tagName).toBe("DIV");
  });

  test("as で指定した ul・li・article・section 要素に ref が渡ること", () => {
    const ulRef = createRef<HTMLUListElement>();
    const liRef = createRef<HTMLLIElement>();
    const articleRef = createRef<HTMLElement>();
    const sectionRef = createRef<HTMLElement>();

    render(
      <>
        <Cluster as="ul" ref={ulRef}>
          <Cluster as="li" ref={liRef}>
            項目
          </Cluster>
        </Cluster>
        <Cluster as="article" ref={articleRef}>
          記事
        </Cluster>
        <Cluster as="section" ref={sectionRef}>
          節
        </Cluster>
      </>,
    );

    expect(ulRef.current?.tagName).toBe("UL");
    expect(liRef.current?.tagName).toBe("LI");
    expect(articleRef.current?.tagName).toBe("ARTICLE");
    expect(sectionRef.current?.tagName).toBe("SECTION");
  });
});
