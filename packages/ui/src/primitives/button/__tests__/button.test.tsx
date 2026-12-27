import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";
import { createRef } from "react";

import { Button, Pressable } from "@analemma/ui/primitives/button";

afterEach(cleanup);

/** ボタンを押した回数を数えるもの。 */
type PressCounter = {
  /** 押した回数。 */
  readonly count: () => number;
  /** onPress に渡す関数。 */
  readonly onPress: () => void;
};

const countPresses = (): PressCounter => {
  let presses = 0;

  return {
    count: () => presses,
    onPress: () => {
      presses += 1;
    },
  };
};

describe("Button", () => {
  test("押すと onPress を呼ぶ", async () => {
    const counter = countPresses();

    render(<Button onPress={counter.onPress}>保存</Button>);
    await userEvent.click(screen.getByRole("button", { name: "保存" }));

    expect(counter.count()).toBe(1);
  });

  test("送信中は、ボタンの名前を残したまま、待っていることをスクリーンリーダーに伝える", () => {
    render(
      <Button pendingLabel="処理中" isPending>
        保存
      </Button>,
    );

    expect(screen.getByRole("button", { name: /保存/v })).toBeDefined();
    expect(screen.getByRole("progressbar", { name: "処理中" })).toBeDefined();
  });

  test("送信中になっても、文言を残し、ボタンの名前を変えない", () => {
    const { rerender } = render(<Button>保存</Button>);
    const idle = screen.getByRole("button", { name: "保存" }).textContent;

    rerender(
      <Button pendingLabel="処理中" isPending>
        保存
      </Button>,
    );

    expect(screen.getByRole("button", { name: "保存" }).textContent).toBe(idle);
  });

  test.each([
    { content: "面の無い、文言だけ", icon: undefined, tone: "quiet" },
    { content: "面の無い、アイコンと文言", icon: "rotate-cw", tone: "quiet" },
    { content: "面のある、アイコンと文言", icon: "rotate-cw", tone: "primary" },
  ] as const)(
    "送信中もボタンの名前を変えず、待っていることを1回だけ伝える($content)",
    ({ icon, tone }) => {
      render(
        <Button icon={icon} pendingLabel="処理中" tone={tone} isPending>
          もう一度試す
        </Button>,
      );

      expect(
        screen.getAllByRole("progressbar", { name: "処理中" }),
      ).toHaveLength(1);
      expect(
        screen.getByRole("button", { name: "もう一度試す" }),
      ).toBeDefined();
    },
  );

  test("送信中でなければ、待っていることを伝えない", () => {
    render(
      <Button isPending={false} pendingLabel="処理中">
        保存
      </Button>,
    );

    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  test("送信中は、押しても onPress を呼ばない", async () => {
    const counter = countPresses();

    render(
      <Button pendingLabel="処理中" isPending onPress={counter.onPress}>
        保存
      </Button>,
    );
    await userEvent.click(screen.getByRole("button", { name: "保存" }));

    expect(counter.count()).toBe(0);
  });

  test("押せないときは、押しても onPress を呼ばない", async () => {
    const counter = countPresses();

    render(
      <Button isDisabled onPress={counter.onPress}>
        保存
      </Button>,
    );
    await userEvent.click(screen.getByRole("button", { name: "保存" }));

    expect(counter.count()).toBe(0);
  });

  test("アクセシブルな名前を渡すと、文言の代わりにその名前で探せる", () => {
    render(<Button aria-label="リンク 2 を上へ">上へ</Button>);

    expect(
      screen.getByRole("button", { name: "リンク 2 を上へ" }),
    ).toBeDefined();
    expect(screen.queryByRole("button", { name: "上へ" })).toBeNull();
  });

  test("アイコンだけのボタンは、文言を出さず、アクセシブルな名前で探せる", () => {
    render(<Button aria-label="ページモジュールを削除" icon="trash-2" />);

    expect(
      screen.getByRole("button", { name: "ページモジュールを削除" })
        .textContent,
    ).toBe("");
  });

  test("文言とアイコンを一緒に渡すと、文言で探せて押すと onPress を呼ぶ", async () => {
    const counter = countPresses();

    render(
      <Button icon="plus" onPress={counter.onPress}>
        画像を追加
      </Button>,
    );

    const button = screen.getByRole("button", { name: "画像を追加" });

    expect(button.textContent).toBe("画像を追加");
    await userEvent.click(button);
    expect(counter.count()).toBe(1);
  });
});

describe("Pressable", () => {
  test("押すと onPress を呼び、ref を button 要素へ渡す", async () => {
    const counter = countPresses();
    const ref = createRef<HTMLButtonElement>();

    render(
      <Pressable onPress={counter.onPress} ref={ref}>
        実行
      </Pressable>,
    );

    const button = screen.getByRole("button", { name: "実行" });

    expect(ref.current === button).toBe(true);
    await userEvent.click(button);
    expect(counter.count()).toBe(1);
  });

  test("送信中や無効のときは、押しても onPress を呼ばない", async () => {
    const counter = countPresses();

    const { rerender } = render(
      <Pressable isPending onPress={counter.onPress}>
        実行
      </Pressable>,
    );

    await userEvent.click(screen.getByRole("button", { name: "実行" }));
    expect(counter.count()).toBe(0);

    rerender(
      <Pressable isDisabled onPress={counter.onPress}>
        実行
      </Pressable>,
    );

    await userEvent.click(screen.getByRole("button", { name: "実行" }));
    expect(counter.count()).toBe(0);
  });
});
