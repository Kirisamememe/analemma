import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";
import { createRef } from "react";

import { BackLink } from "../back-link";

afterEach(cleanup);

describe("BackLink", () => {
  test("戻るリンクの文言だけをリンク名にし、href と ref をリンク要素へ渡す", () => {
    const ref = createRef<HTMLAnchorElement>();

    render(
      <BackLink href="/articles" ref={ref}>
        記事の一覧
      </BackLink>,
    );

    const link = screen.getByRole("link", { name: "記事の一覧" });

    expect(link.getAttribute("href")).toBe("/articles");
    expect<HTMLElement | null>(ref.current).toBe(link);
  });
});
