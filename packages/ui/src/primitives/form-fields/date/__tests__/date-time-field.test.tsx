import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  spyOn,
  test,
} from "bun:test";
import { type ReactNode, useState } from "react";

import { DateTimeField } from "@analemma/ui/primitives/form-fields/date/date-time-field";

beforeEach(() => {
  const selection = window.getSelection();

  if (selection === null) {
    throw new Error("Selection を取得できませんでした。");
  }

  spyOn(selection, "collapse").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  mock.restore();
});

const INCOMPLETE = "年・月・日・時・分を入力してください。";

/** 呼び出し元の代わりに渡す値。 */
type HarnessProps = {
  /** 最初の日時。 */
  initial: string | null;
  /** 知らせた値を書き足す配列。 */
  changes: (string | null)[];
};

/** 知らせた値を欄に戻し、知らせた値を記録する、呼び出し元の代わり。 */
const Harness = ({ initial, changes }: HarnessProps): ReactNode => {
  const [value, setValue] = useState(initial);

  return (
    <DateTimeField
      incompleteMessage={INCOMPLETE}
      label="公開日時"
      name="datetime"
      value={value}
      onChange={(next) => {
        changes.push(next);
        setValue(next);
      }}
    />
  );
};

/** 欄の segment を、読み上げの名前で探す。 */
const segment = (part: string): HTMLElement =>
  screen.getByRole("spinbutton", {
    name: new RegExp(`${part}.*公開日時`, "iv"),
  });

describe("DateTimeField", () => {
  test("時差付きの日時を、ブラウザの時間帯の年・月・日・時・分で出す", () => {
    const value = "2026-12-01T00:05:00+09:00";
    const local = new Date(value);

    render(
      <DateTimeField
        incompleteMessage={INCOMPLETE}
        label="公開日時"
        name="datetime"
        value={value}
      />,
    );

    expect(
      ["year", "month", "day", "hour", "minute"].map((part) =>
        Number(segment(part).getAttribute("aria-valuenow")),
      ),
    ).toEqual([
      local.getFullYear(),
      local.getMonth() + 1,
      local.getDate(),
      local.getHours(),
      local.getMinutes(),
    ]);
  });

  test("分を変えると、欄に出さない秒とミリ秒は残したまま、UTC の ISO 8601 で知らせる", async () => {
    const changes: (string | null)[] = [];
    const user = userEvent.setup();

    render(<Harness changes={changes} initial="2026-12-01T00:05:12.345Z" />);

    await user.click(segment("minute"));
    await user.keyboard("45");

    const expected = new Date("2026-12-01T00:05:12.345Z");

    expected.setMinutes(45);
    expect(changes.at(-1)).toBe(expected.toISOString());
  });

  test("すべての segment を消すと、日時が無いこと(null)を知らせる", async () => {
    const changes: (string | null)[] = [];
    const user = userEvent.setup();

    render(<Harness changes={changes} initial="2026-12-01T00:05:00Z" />);

    for (const part of ["year", "month", "day", "hour", "minute"]) {
      await user.click(segment(part));
      await user.keyboard("{Backspace}{Backspace}{Backspace}{Backspace}");
    }

    expect(changes.at(-1)).toBeNull();
  });

  test("空の欄に年から分まで入れると、ブラウザの時間帯の日時として知らせる", async () => {
    const changes: (string | null)[] = [];
    const user = userEvent.setup();

    render(<Harness changes={changes} initial={null} />);

    for (const [part, typed] of [
      ["year", "2026"],
      ["month", "12"],
      ["day", "1"],
      ["hour", "9"],
      ["minute", "30"],
    ] as const) {
      await user.click(segment(part));
      await user.keyboard(typed);
    }

    expect(changes.at(-1)).toBe(new Date(2026, 11, 1, 9, 30).toISOString());
  });

  test("一部だけ入れて欄を出ると、未完の知らせを出す", async () => {
    const user = userEvent.setup();

    render(
      <>
        <DateTimeField
          incompleteMessage={INCOMPLETE}
          label="公開日時"
          name="datetime"
          value={null}
        />
        <button type="button">次へ</button>
      </>,
    );

    await user.click(segment("year"));
    await user.keyboard("2026");
    await user.click(screen.getByRole("button", { name: "次へ" }));

    expect(screen.getByText(INCOMPLETE)).toBeDefined();
  });
});
