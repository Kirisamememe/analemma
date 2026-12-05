import { afterEach, beforeEach, describe, expect, jest, test } from "bun:test";

import { createBackupScheduler } from "../create-backup-scheduler";

import type { ArticleBackup, BackupWrite } from "@/local-store/article-backups";

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

const settle = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
};

const advance = async (ms: number): Promise<void> => {
  jest.advanceTimersByTime(ms);
  await settle();
};

const setUp = (save?: (backup: ArticleBackup) => Promise<BackupWrite>) => {
  const content = { body: "", title: "" };
  const saved: ArticleBackup[] = [];
  const results: BackupWrite[] = [];
  const reads = { count: 0 };

  const scheduler = createBackupScheduler({
    read: () => {
      reads.count += 1;

      return {
        articleId: "a",
        body: content.body,
        title: content.title,
        slug: "",
        datetime: "",
        coverImageId: null,
        summary: "",
        tagIds: [],
      };
    },
    save:
      save ??
      ((backup) => {
        saved.push(backup);

        return Promise.resolve({ _tag: "Saved", savedAt: backup.savedAt });
      }),
    onResult: (result) => {
      results.push(result);
    },
  });

  return { content, saved, results, reads, scheduler };
};

describe("バックアップを書くタイマー", () => {
  test("本文の入力から4秒後に記事情報を変えても、最初の入力から9秒で、両方をまとめて1回だけ書く", async () => {
    const { content, saved, scheduler } = setUp();

    content.body = "body";
    scheduler.touch();
    await advance(4000);
    content.title = "Title";
    scheduler.touch();
    await advance(1000);

    expect(saved).toHaveLength(0);

    await advance(3999);

    expect(saved).toHaveLength(0);

    await advance(1);

    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ body: "body", title: "Title" });

    await advance(20_000);

    expect(saved).toHaveLength(1);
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
    const pending: ((result: BackupWrite) => void)[] = [];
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

    pending[0]?.({ _tag: "Saved", savedAt: "first" });
    await settle();

    expect(calls.count).toBe(2);
  });

  test("結果を受け取る関数が無くても、書く", async () => {
    const saved: ArticleBackup[] = [];

    const scheduler = createBackupScheduler({
      read: () => ({
        articleId: "a",
        body: "body",
        title: "",
        slug: "",
        datetime: "",
        coverImageId: null,
        summary: "",
        tagIds: [],
      }),
      save: (backup) => {
        saved.push(backup);

        return Promise.resolve({ _tag: "Saved", savedAt: backup.savedAt });
      },
    });

    scheduler.touch();
    await scheduler.flush();

    expect(saved).toHaveLength(1);
  });

  test("書いた結果と、書けなかった結果を知らせる", async () => {
    const { results, scheduler } = setUp();

    scheduler.touch();
    await scheduler.flush();

    expect(results.map(({ _tag }) => _tag)).toEqual(["Saved"]);

    const failing = setUp(() => Promise.reject(new Error("full")));

    failing.scheduler.touch();
    await failing.scheduler.flush();

    expect(failing.results).toEqual([{ _tag: "Failed" }]);
  });
});
