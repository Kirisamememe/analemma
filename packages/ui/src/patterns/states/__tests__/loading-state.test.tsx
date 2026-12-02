import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { LoadingState } from "@analemma/ui/patterns/states/loading-state";

afterEach(cleanup);

describe("LoadingState", () => {
  test.each(["list", "form", "media"] as const)(
    "%s の形でも、骨組みは読ませず、読み込んでいることだけを伝える",
    async (layout) => {
      render(<LoadingState label="読み込んでいます" layout={layout} />);

      const status = screen.getByRole("status");
      expect(status.textContent).toBe("");
      expect(status.contains(await screen.findByText("読み込んでいます"))).toBe(
        true,
      );
    },
  );
});
