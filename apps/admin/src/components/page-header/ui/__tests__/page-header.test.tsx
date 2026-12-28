import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { PageHeader } from "@/components/page-header/ui/page-header";

afterEach(cleanup);

describe("PageHeader", () => {
  test("条件で出さない操作(false)と空の補足は、無いものとして扱う", () => {
    render(
      <PageHeader actions={false} description="" title="ページモジュール" />,
    );

    expect(screen.queryByRole("paragraph")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
