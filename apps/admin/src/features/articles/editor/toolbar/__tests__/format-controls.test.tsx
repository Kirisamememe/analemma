import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";

import { FormatControls } from "../format-controls";

import type { FormatCommands } from "@/features/articles/editor/logic/body-editor";
import type { ValueStore } from "@/features/articles/value-store";
import { IDLE_FORMAT_COMMANDS } from "@/testing/idle-format-commands";
import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

/** 値を書き換えて知らせる、作り物の入れ物。 */
const createFlag = () => {
  let value = false;
  const listeners = new Set<() => void>();

  const store: ValueStore<boolean> = {
    get: () => value,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
  };

  return {
    store,
    set: (next: boolean) => {
      value = next;

      for (const listener of listeners) listener();
    },
  };
};

/** 頼まれた操作を書き留める、作り物の付け外しの操作。 */
const setUp = (initialSelection = "") => {
  let selection = initialSelection;
  const calls: unknown[][] = [];
  const undo = createFlag();
  const redo = createFlag();

  const editor: FormatCommands = {
    ...IDLE_FORMAT_COMMANDS,
    toggleFormat: (format) => {
      calls.push(["toggleFormat", format]);
    },
    setHeading: (level) => {
      calls.push(["setHeading", level]);
    },
    insertLink: (link) => {
      calls.push(["insertLink", link]);
    },
    undo: () => {
      calls.push(["undo"]);
    },
    redo: () => {
      calls.push(["redo"]);
    },
  };

  renderWithI18n(
    <FormatControls
      mount={{
        canUndo: undo.store,
        canRedo: redo.store,
        format: (change) => {
          change(editor);
        },
        selectedText: () => selection,
        insertImage: (image, caption) => {
          calls.push(["insertImage", image.id, caption]);
        },
      }}
    />,
    "ja",
  );

  return {
    calls,
    undo,
    redo,
    select: (text: string) => {
      selection = text;
    },
  };
};

describe("FormatControls", () => {
  test("押した書式のボタンと選んだ見出しを、開いているエディタで行う", async () => {
    const user = userEvent.setup();
    const { calls } = setUp();

    await user.click(screen.getByRole("button", { name: "太字" }));
    await user.click(screen.getByRole("button", { name: "見出し" }));
    await user.click(await screen.findByRole("menuitem", { name: "見出し 2" }));
    await user.click(screen.getByRole("button", { name: "見出し" }));
    await user.click(await screen.findByRole("menuitem", { name: "段落" }));

    await waitFor(() => {
      expect(calls).toEqual([
        ["toggleFormat", "strong"],
        ["setHeading", 2],
        ["setHeading", null],
      ]);
    });
  });

  test("取り消せるようになるまで「元に戻す」を、やり直せるようになるまで「やり直す」を押せない", async () => {
    const user = userEvent.setup();
    const { calls, undo, redo } = setUp();
    const undoButton = screen.getByRole("button", { name: "元に戻す" });
    const redoButton = screen.getByRole("button", { name: "やり直す" });

    expect(undoButton.hasAttribute("disabled")).toBe(true);
    expect(redoButton.hasAttribute("disabled")).toBe(true);

    act(() => {
      undo.set(true);
    });

    expect(redoButton.hasAttribute("disabled")).toBe(true);

    await user.click(undoButton);

    act(() => {
      undo.set(false);
      redo.set(true);
    });

    expect(undoButton.hasAttribute("disabled")).toBe(true);

    await user.click(redoButton);

    expect(calls).toEqual([["undo"], ["redo"]]);
  });

  test("リンクは、選んでいる文字を入れた Dialog で URL を受け取り、差し込んで閉じる", async () => {
    const user = userEvent.setup();
    const { calls } = setUp("冬の朝");

    await user.click(screen.getByRole("button", { name: "リンク" }));

    const dialog = await screen.findByRole("dialog", { name: "リンク" });
    const text = screen.getByRole("textbox", { name: /^リンクの文字/v });

    expect(dialog).toBeDefined();
    expect(text).toHaveProperty("value", "冬の朝");

    await user.type(
      screen.getByRole("textbox", { name: /^URL/v }),
      " https://example.com/ ",
    );
    await user.click(screen.getByRole("button", { name: "挿入" }));

    await waitFor(() => {
      expect(calls).toEqual([
        ["insertLink", { text: "冬の朝", url: "https://example.com/" }],
      ]);
    });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  test("リンクの Dialog は、開くたびにそのときの選んでいる文字から始める", async () => {
    const user = userEvent.setup();
    const { select } = setUp("冬の朝");

    await user.click(screen.getByRole("button", { name: "リンク" }));
    await user.click(await screen.findByRole("button", { name: "キャンセル" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });

    select("1行目\n2行目");
    await user.click(screen.getByRole("button", { name: "リンク" }));

    expect(
      await screen.findByRole("textbox", { name: /^リンクの文字/v }),
    ).toHaveProperty("value", "1行目 2行目");
  });

  test("リンクの URL が空なら、入れるよう知らせて差し込まない", async () => {
    const user = userEvent.setup();
    const { calls } = setUp();

    await user.click(screen.getByRole("button", { name: "リンク" }));
    await user.click(await screen.findByRole("button", { name: "挿入" }));

    expect(await screen.findByText("URL を入力してください。")).toBeDefined();
    expect(calls).toEqual([]);
    expect(screen.getByRole("dialog", { name: "リンク" })).toBeDefined();
  });
});
