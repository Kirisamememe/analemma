import { describe, expect, test } from "bun:test";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";

import { type ArticleBackup, createArticleBackups } from "../article-backups";

const backupOf = (articleId: string, body: string): ArticleBackup => ({
  articleId,
  savedAt: "2026-12-05T01:00:00.000Z",
  body,
  title: "Title",
  slug: "",
  datetime: "2026-12-05T01:00",
  coverImageId: null,
  summary: "",
  tagIds: ["tag-1", "tag-2"],
});

const putRaw = (factory: IDBFactory, value: unknown): Promise<void> =>
  new Promise((resolve, reject) => {
    const opening = factory.open("analemma-admin");

    opening.addEventListener("error", () => {
      reject(new Error("開けませんでした", { cause: opening.error }));
    });
    opening.addEventListener("success", () => {
      const db = opening.result;
      const transaction = db.transaction("articleBackups", "readwrite");

      transaction.objectStore("articleBackups").put(value);
      transaction.addEventListener("complete", () => {
        db.close();
        resolve();
      });
      transaction.addEventListener("error", () => {
        reject(new Error("書けませんでした", { cause: transaction.error }));
      });
    });
  });

const freshStorage = () => ({ indexedDB: new IDBFactory(), IDBKeyRange });

describe("記事のバックアップ", () => {
  test("保存した内容を、そのまま読める", async () => {
    const backups = createArticleBackups(freshStorage());
    const backup = backupOf("a", "# Title\n\nbody");

    expect(await backups.save(backup)).toEqual({
      _tag: "Saved",
      savedAt: backup.savedAt,
    });
    expect(await backups.load("a")).toEqual({ _tag: "Found", backup });
  });

  test("入力の途中で、検証を通らない値も残せる", async () => {
    const backups = createArticleBackups(freshStorage());
    const backup = { ...backupOf("a", ""), title: "", slug: "Not A Slug!" };

    await backups.save(backup);

    expect(await backups.load("a")).toEqual({ _tag: "Found", backup });
  });

  test("別の記事のバックアップは、混ざらない", async () => {
    const backups = createArticleBackups(freshStorage());
    const first = backupOf("a", "first");
    const second = backupOf("b", "second");

    await backups.save(first);
    await backups.save(second);

    expect(await backups.load("a")).toEqual({ _tag: "Found", backup: first });
    expect(await backups.load("b")).toEqual({ _tag: "Found", backup: second });
  });

  test("同じ記事を2回保存すると、後の内容だけが残る", async () => {
    const backups = createArticleBackups(freshStorage());
    const latest = backupOf("a", "latest");

    await backups.save(backupOf("a", "older"));
    await backups.save(latest);

    expect(await backups.load("a")).toEqual({ _tag: "Found", backup: latest });
  });

  test("保存していない記事は、まだ無いと返す", async () => {
    const backups = createArticleBackups(freshStorage());

    expect(await backups.load("a")).toEqual({ _tag: "Missing" });
  });

  test("形の違う値が入っていたら、読めなかったと返す", async () => {
    const storage = freshStorage();
    const backups = createArticleBackups(storage);

    await backups.save(backupOf("a", "body"));

    await putRaw(storage.indexedDB, { articleId: "a", body: 1 });

    expect(await backups.load("a")).toEqual({ _tag: "Failed" });
  });

  test("IndexedDB が開けないときは、例外を投げず、失敗を返す", async () => {
    class BrokenFactory extends IDBFactory {
      override open(): never {
        throw new DOMException("denied", "SecurityError");
      }
    }

    const backups = createArticleBackups({
      indexedDB: new BrokenFactory(),
      IDBKeyRange,
    });

    expect(await backups.save(backupOf("a", "body"))).toEqual({
      _tag: "Failed",
    });
    expect(await backups.load("a")).toEqual({ _tag: "Failed" });
  });
});
