import { describe, expect, test } from "bun:test";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";

import { createBackupScheduler } from "../create-backup-scheduler";

import { createArticleBackups } from "@/local-store/article-backups";

const setUp = () => {
  const backups = createArticleBackups({
    indexedDB: new IDBFactory(),
    IDBKeyRange,
  });

  const open = (articleId: string) => {
    const content = { body: "", title: "" };

    const scheduler = createBackupScheduler({
      read: () => ({
        articleId,
        body: content.body,
        title: content.title,
        slug: "slug",
        datetime: "2026-12-05T01:00",
        coverImageId: null,
        summary: "",
        tagIds: [],
      }),
      save: backups.save,
    });

    return { content, scheduler };
  };

  return { backups, open };
};

describe("編集中の内容のバックアップ", () => {
  test("本文だけの変更と、記事情報だけの変更を、それぞれ同じブラウザで取り出せる", async () => {
    const { backups, open } = setUp();
    const { content, scheduler } = open("a");

    content.body = "# Title\n\nbody";
    content.title = "Title";
    scheduler.touch();
    await scheduler.flush();

    content.body = "# Title\n\nbody edited";
    scheduler.touch();
    await scheduler.flush();

    expect(await backups.load("a")).toMatchObject({
      _tag: "Found",
      backup: { body: "# Title\n\nbody edited", title: "Title" },
    });

    content.title = "Renamed";
    scheduler.touch();
    await scheduler.flush();

    expect(await backups.load("a")).toMatchObject({
      _tag: "Found",
      backup: { body: "# Title\n\nbody edited", title: "Renamed" },
    });
  });

  test("別の記事のバックアップは、混ざらない", async () => {
    const { backups, open } = setUp();
    const first = open("a");
    const second = open("b");

    first.content.body = "first";
    second.content.body = "second";
    first.scheduler.touch();
    second.scheduler.touch();
    await first.scheduler.flush();
    await second.scheduler.flush();

    expect(await backups.load("a")).toMatchObject({
      backup: { articleId: "a", body: "first" },
    });
    expect(await backups.load("b")).toMatchObject({
      backup: { articleId: "b", body: "second" },
    });
  });
});
