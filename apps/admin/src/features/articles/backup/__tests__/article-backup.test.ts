import { describe, expect, test } from "bun:test";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";

import { articleBackup } from "../article-backup";

import { openLocalDatabase } from "@/local-store/local-database";
import { localTable } from "@/local-store/local-table";

const FIRST_VERSION = {
  id: "019c0000-0000-7000-8000-000000000001",
  updatedAt: "2026-12-05T01:00:00.000Z",
  slug: "winter-morning",
  title: "冬の朝",
  datetime: "2026-12-05T10:00:00+09:00",
  coverImageId: "019c0000-0000-7000-8000-0000000000b1",
  summary: "朝の散歩の記録",
  tags: [{ id: "019c0000-0000-7000-8000-0000000000a1", name: "日常" }],
  body: "# 冬の朝\n\n外に出た。",
};

const setUp = () =>
  localTable(openLocalDatabase({ indexedDB: new IDBFactory(), IDBKeyRange }), {
    name: "articleBackups",
    schema: articleBackup,
  });

describe("記事の書きかけのバックアップ", () => {
  test("公開中の記事の内容を、そのまま残せる", async () => {
    const backups = setUp();

    await backups.save(FIRST_VERSION.id, FIRST_VERSION);

    expect(await backups.load(FIRST_VERSION.id)).toMatchObject({
      _tag: "Found",
      value: FIRST_VERSION,
    });
  });

  test("タイトル・slug・日時が無い書きかけや、書きかけの slug も残せる", async () => {
    const backups = setUp();

    const editing = {
      ...FIRST_VERSION,
      slug: "Winter Mor",
      title: null,
      datetime: null,
      body: "",
    };

    expect(await backups.save(editing.id, editing)).toMatchObject({
      _tag: "Saved",
    });
    expect(await backups.load(editing.id)).toMatchObject({ value: editing });
  });

  test("最初のバージョンで書いたバックアップの値を、今の形で読める", () => {
    expect(articleBackup.safeParse(FIRST_VERSION).success).toBe(true);
  });
});
