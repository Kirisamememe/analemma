import { afterEach, beforeEach, describe, expect, jest, test } from "bun:test";

import { createBackupScheduler } from "../create-backup-scheduler";

import type { LocalWrite } from "@/local-store/local-table";

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

type Content = {
  /** 本文。 */
  body: string;
  /** タイトル。 */
  title: string;
};

const settle = (): Promise<void> =>
  new Promise((resolve) => {
    setImmediate(resolve);
  });

const advance = async (ms: number): Promise<void> => {
  jest.advanceTimersByTime(ms);
  await settle();
};

const SAVED: LocalWrite = { _tag: "Saved", savedAt: "2026-12-05T01:00:00Z" };

const setUp = (save?: (content: Content) => Promise<LocalWrite>) => {
  const content: Content = { body: "", title: "" };
  const saved: Content[] = [];
  const results: LocalWrite[] = [];
  const reads = { count: 0 };

  const scheduler = createBackupScheduler({
    read: () => {
      reads.count += 1;

      return { ...content };
    },
    save:
      save ??
      ((value) => {
        saved.push(value);

        return Promise.resolve(SAVED);
      }),
    onResult: (result) => {
      results.push(result);
    },
  });

  return { content, saved, results, reads, scheduler };
};

describe("バックアップを書くタイマー", () => {
  test("最初の入力から5秒後に、待つ間の入力もまとめて1回だけ書く", async () => {
    const { content, saved, scheduler } = setUp();

    content.body = "body";
    scheduler.touch();
    await advance(4000);
    content.title = "Title";
    scheduler.touch();
    await advance(999);

    expect(saved).toHaveLength(0);

    await advance(1);

    expect(saved).toEqual([{ body: "body", title: "Title" }]);

    await advance(20_000);

    expect(saved).toHaveLength(1);
  });

  test("打ち続けている間も、5秒ごとに書く", async () => {
    const { content, saved, scheduler } = setUp();

    for (const second of Array.from({ length: 12 }, (_, index) => index)) {
      content.body = `body ${String(second)}`;
      scheduler.touch();
      await advance(1000);
    }

    expect(saved.map(({ body }) => body)).toEqual(["body 4", "body 9"]);
  });

  test("内容は、書くときにだけ読む", async () => {
    const { reads, scheduler } = setUp();

    scheduler.touch();
    scheduler.touch();
    scheduler.touch();

    expect(reads.count).toBe(0);

    await advance(5000);

    expect(reads.count).toBe(1);
  });

  test("flush で、待たずに1回書き、その後のタイマーでは書かない", async () => {
    const { saved, scheduler } = setUp();

    scheduler.touch();
    await scheduler.flush();

    expect(saved).toHaveLength(1);

    await advance(10_000);

    expect(saved).toHaveLength(1);
  });

  test("待っている書き込みが無ければ、flush は何も書かない", async () => {
    const { saved, scheduler } = setUp();

    await scheduler.flush();

    expect(saved).toHaveLength(0);
  });

  test("cancel の後は、書かない", async () => {
    const { saved, scheduler } = setUp();

    scheduler.touch();
    scheduler.cancel();
    await advance(10_000);

    expect(saved).toHaveLength(0);
  });

  test("前の書き込みが終わるまで、次の書き込みを始めない", async () => {
    const pending: ((result: LocalWrite) => void)[] = [];
    const calls = { count: 0 };

    const { scheduler } = setUp(() => {
      calls.count += 1;

      return new Promise((resolve) => {
        pending.push(resolve);
      });
    });

    scheduler.touch();
    await advance(5000);
    scheduler.touch();
    await advance(5000);

    expect(calls.count).toBe(1);

    pending[0]?.(SAVED);
    await settle();

    expect(calls.count).toBe(2);
  });

  test("結果を受け取る関数が無くても、書く", async () => {
    const saved: string[] = [];

    const scheduler = createBackupScheduler({
      read: () => "body",
      save: (value) => {
        saved.push(value);

        return Promise.resolve(SAVED);
      },
    });

    scheduler.touch();
    await scheduler.flush();

    expect(saved).toEqual(["body"]);
  });

  test("書いた結果と、書けなかった結果を知らせる", async () => {
    const { results, scheduler } = setUp();

    scheduler.touch();
    await scheduler.flush();

    expect(results).toEqual([SAVED]);

    const failing = setUp(() => Promise.reject(new Error("full")));

    failing.scheduler.touch();
    await failing.scheduler.flush();

    expect(failing.results).toEqual([{ _tag: "Failed" }]);
  });

  test("結果を受け取る関数が例外を投げても、次の書き込みを続ける", async () => {
    const saved: string[] = [];

    const scheduler = createBackupScheduler({
      read: () => "body",
      save: (value) => {
        saved.push(value);

        return Promise.resolve(SAVED);
      },
      onResult: () => {
        throw new Error("broken");
      },
    });

    scheduler.touch();
    await scheduler.flush().catch(() => undefined);
    scheduler.touch();
    await scheduler.flush().catch(() => undefined);

    expect(saved).toEqual(["body", "body"]);
  });
});
