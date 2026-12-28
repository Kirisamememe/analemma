import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, mock, test } from "bun:test";

import { Link } from "@analemma/ui/primitives/navigation";

afterEach(cleanup);

describe("Link", () => {
  test("押すと onPress を呼ぶ", async () => {
    const onPress = mock(() => {});

    render(
      <Link href="/security" onPress={onPress}>
        セキュリティ
      </Link>,
    );

    await userEvent.click(screen.getByRole("link", { name: "セキュリティ" }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
