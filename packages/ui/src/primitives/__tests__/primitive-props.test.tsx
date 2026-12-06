import { render } from "@testing-library/react";
import { describe, expect, test } from "bun:test";
import { createRef } from "react";

import { Badge } from "../badge";
import { Notice } from "../notice";
import { Separator } from "../separator";

describe("基本部品の ref", () => {
  test("Badge は span 要素に ref を渡すこと", () => {
    const ref = createRef<HTMLSpanElement>();

    render(
      <Badge className={["shrink-0", "ms-2"]} ref={ref} tone="neutral">
        公開
      </Badge>,
    );

    expect(ref.current?.tagName).toBe("SPAN");
  });

  test("Notice は div 要素に ref を渡すこと", () => {
    const ref = createRef<HTMLDivElement>();

    render(
      <Notice className={["min-w-0", "shrink-0"]} ref={ref} tone="info">
        お知らせ
      </Notice>,
    );

    expect(ref.current?.tagName).toBe("DIV");
  });

  test("Separator は区切り要素に ref を渡すこと", () => {
    const ref = createRef<HTMLElement>();

    render(<Separator className={["shrink-0"]} ref={ref} />);

    expect(ref.current).not.toBeNull();
  });
});
