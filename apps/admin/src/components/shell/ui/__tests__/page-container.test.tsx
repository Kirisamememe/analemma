import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";
import { createRef } from "react";

import { PageContainer } from "../page-container";

describe("PageContainer", () => {
  afterEach(cleanup);

  test("div 要素に ref を渡し、指定した幅で中身を描画すること", () => {
    const ref = createRef<HTMLDivElement>();

    render(
      <PageContainer className="shrink-0" ref={ref} width="page">
        中身
      </PageContainer>,
    );

    expect(ref.current?.tagName).toBe("DIV");
    expect(ref.current?.textContent).toBe("中身");
  });
});
