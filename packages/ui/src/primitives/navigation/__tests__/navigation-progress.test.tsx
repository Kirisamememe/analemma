import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { NavigationProgress } from "@analemma/ui/primitives/navigation/navigation-progress";

afterEach(cleanup);

describe("NavigationProgress", () => {
  test("読み込んでいる間だけ、読み込み中の progressbar を出す", () => {
    const { rerender } = render(
      <NavigationProgress label="読み込んでいます" isActive />,
    );

    expect(
      screen.getByRole("progressbar", { name: "読み込んでいます" }),
    ).toBeDefined();

    rerender(<NavigationProgress label="読み込んでいます" isActive={false} />);

    expect(screen.queryByRole("progressbar")).toBeNull();
  });
});
