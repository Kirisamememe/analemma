import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";
import { type ReactNode, useState } from "react";

import { DialogFrame } from "../dialog-frame";
import { DialogTitle } from "../dialog-title";

afterEach(cleanup);

type Props = {
  /** ロックするか。 */
  isLocked?: boolean;
};

const SampleDialog = ({ isLocked = false }: Props): ReactNode => {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <DialogFrame
      isLocked={isLocked}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      size="compact"
    >
      <DialogTitle>処理中</DialogTitle>
    </DialogFrame>
  );
};

describe("DialogFrame", () => {
  test("DialogTitle を見出しに結び付け、Escape で閉じられる", async () => {
    render(<SampleDialog />);

    expect(await screen.findByRole("dialog", { name: "処理中" })).toBeDefined();

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("isLocked が true の間は Escape で閉じない", async () => {
    render(<SampleDialog isLocked />);

    expect(await screen.findByRole("dialog", { name: "処理中" })).toBeDefined();

    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("dialog", { name: "処理中" })).toBeDefined();
  });
});
