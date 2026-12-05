import { describe, expect, test } from "bun:test";

import {
  SAVE_DELAY,
  type SaveTimer,
  createSaveScheduler,
} from "../create-save-scheduler";

type Waiting = {
  /** 呼ぶ時刻。 */
  readonly at: number;
  /** 呼ぶ関数。 */
  readonly run: () => void;
};

const createManualTimer = () => {
  const state = { now: 0, waiting: [] as Waiting[] };

  const timer: SaveTimer = {
    start: (run, delay) => {
      const waiting = { at: state.now + delay, run };

      state.waiting.push(waiting);

      return () => {
        state.waiting = state.waiting.filter((item) => item !== waiting);
      };
    },
  };

  const advance = async (ms: number): Promise<void> => {
    state.now += ms;

    const due = state.waiting.filter(({ at }) => at <= state.now);

    state.waiting = state.waiting.filter(({ at }) => at > state.now);

    for (const { run } of due) run();

    await Promise.resolve();
    await Promise.resolve();
  };

  return { timer, advance };
};

const setUp = () => {
  const content = { body: "" };
  const saved: string[] = [];
  const { timer, advance } = createManualTimer();

  const scheduler = createSaveScheduler({
    save: () => {
      saved.push(content.body);

      return Promise.resolve();
    },
    timer,
  });

  return { content, saved, scheduler, advance };
};

describe("createSaveScheduler", () => {
  test("最初の変更から5秒後に、待つ間の変更もまとめて1回だけ、最新の内容を保存する", async () => {
    const { content, saved, scheduler, advance } = setUp();

    content.body = "a";
    scheduler.touch();
    await advance(4000);
    content.body = "ab";
    scheduler.touch();
    await advance(SAVE_DELAY - 4001);

    expect(saved).toEqual([]);

    await advance(1);

    expect(saved).toEqual(["ab"]);

    await advance(20_000);

    expect(saved).toEqual(["ab"]);
  });

  test("変更が続く間も、5秒ごとに保存する", async () => {
    const { content, saved, scheduler, advance } = setUp();

    for (const second of Array.from({ length: 12 }, (_, index) => index)) {
      content.body = String(second);
      scheduler.touch();
      await advance(1000);
    }

    expect(saved).toEqual(["4", "9"]);
  });

  test("flush は、待たずに1回保存し、その後のタイマーでは保存しない", async () => {
    const { saved, scheduler, advance } = setUp();

    scheduler.touch();
    await scheduler.flush();

    expect(saved).toHaveLength(1);

    await advance(10_000);

    expect(saved).toHaveLength(1);
  });

  test("待っている保存が無ければ、flush は何も保存しない", async () => {
    const { saved, scheduler } = setUp();

    await scheduler.flush();

    expect(saved).toEqual([]);
  });

  test("cancel の後は、保存しない", async () => {
    const { saved, scheduler, advance } = setUp();

    scheduler.touch();
    scheduler.cancel();
    await advance(10_000);

    expect(saved).toEqual([]);
  });

  test("前の保存が終わるまで、次の保存を始めない", async () => {
    const pending: (() => void)[] = [];
    const { timer, advance } = createManualTimer();

    const scheduler = createSaveScheduler({
      save: () =>
        new Promise((resolve) => {
          pending.push(resolve);
        }),
      timer,
    });

    scheduler.touch();
    await advance(SAVE_DELAY);
    scheduler.touch();
    await advance(SAVE_DELAY);

    expect(pending).toHaveLength(1);

    pending[0]?.();
    await advance(0);

    expect(pending).toHaveLength(2);
  });

  test("保存が想定外の失敗で終わったら flush がその失敗を返し、次の保存は続ける", async () => {
    const failure = new Error("broken");
    const calls = { count: 0 };
    const { timer } = createManualTimer();

    const scheduler = createSaveScheduler({
      save: () => {
        calls.count += 1;

        return calls.count === 1 ? Promise.reject(failure) : Promise.resolve();
      },
      timer,
    });

    scheduler.touch();

    expect(await scheduler.flush().catch((error: unknown) => error)).toBe(
      failure,
    );

    scheduler.touch();
    await scheduler.flush();

    expect(calls.count).toBe(2);
  });
});
