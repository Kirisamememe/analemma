import { describe, expect, test } from "bun:test";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";

import { ARTICLE_BACKUPS, articleBackup } from "../article-backup";

import { openLocalDatabase } from "@/local-store/local-database";

const FIRST_VERSION = {
  id: "019c0000-0000-7000-8000-000000000001",
  updatedAt: "2026-12-05T01:00:00.000Z",
  slug: "winter-morning",
  title: "冬の朝",
  datetime: "2026-12-05T10:00:00+09:00",
  coverImageId: "019c0000-0000-7000-8000-0000000000b1",
  summary: "朝の散歩の記録",
  body: "# 冬の朝\n\n外に出た。",
};

const setUp = () =>
  openLocalDatabase({ indexedDB: new IDBFactory(), IDBKeyRange }).table(
    ARTICLE_BACKUPS,
  );

describe("記事の書きかけのバックアップ", () => {
  test("公開中の記事の内容を、そのまま残せる", async () => {
    const backups = setUp();

    await backups.save(FIRST_VERSION.id, { value: FIRST_VERSION, seen: null });

    expect(await backups.load(FIRST_VERSION.id)).toMatchObject({
      _tag: "Found",
      value: FIRST_VERSION,
    });
  });

  test("タイトル・slug・日時が無い書きかけや、書きかけの slug も残せる", async () => {
    const backups = setUp();
    let seen: string | null = null;

    for (const editing of [
      {
        ...FIRST_VERSION,
        slug: null,
        title: null,
        datetime: null,
        coverImageId: null,
        summary: null,
        body: "",
      },
      { ...FIRST_VERSION, slug: "Winter Mor" },
    ]) {
      const written = await backups.save(editing.id, {
        value: editing,
        seen,
      });

      expect(written).toMatchObject({ _tag: "Saved" });
      seen = written._tag === "Saved" ? written.savedAt : null;
      expect(await backups.load(editing.id)).toMatchObject({ value: editing });
    }
  });

  test("最初のバージョンで書いたバックアップの値を、今の形で読める", () => {
    expect(articleBackup.safeParse(FIRST_VERSION).success).toBe(true);
  });
});
