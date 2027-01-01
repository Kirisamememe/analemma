import { describe, expect, test } from "bun:test";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";
import { z } from "zod";

import { openLocalDatabase } from "../local-database";

const note = z.object({ text: z.string().max(10) });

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

const setUp = () => {
  const indexedDB = new IDBFactory();

  const notes = openLocalDatabase({ indexedDB, IDBKeyRange }).table({
    name: "articleBackups",
    schema: note,
  });

  return { indexedDB, notes };
};

describe("IndexedDB のテーブル", () => {
  test("書いた値と日時を、そのまま読める", async () => {
    const { notes } = setUp();

    const written = await notes.save("a", {
      value: { text: "first" },
      seen: null,
    });

    const read = await notes.load("a");

    expect(read).toMatchObject({ _tag: "Found", value: { text: "first" } });
    expect(written).toEqual({
      _tag: "Saved",
      savedAt: read._tag === "Found" ? read.savedAt : "",
    });
  });

  test("消した値は無いものとして読め、無いキーを消しても失敗しない", async () => {
    const { notes } = setUp();

    await notes.save("a", { value: { text: "first" }, seen: null });
    expect(await notes.remove("a")).toEqual({ _tag: "Removed" });
    expect(await notes.remove("b")).toEqual({ _tag: "Removed" });
    expect(await notes.load("a")).toEqual({ _tag: "Missing" });
  });

  test("別のキーの値は、混ざらない", async () => {
    const { notes } = setUp();

    await notes.save("a", { value: { text: "first" }, seen: null });
    await notes.save("b", { value: { text: "second" }, seen: null });

    expect(await notes.load("a")).toMatchObject({ value: { text: "first" } });
    expect(await notes.load("b")).toMatchObject({ value: { text: "second" } });
  });

  test("前に書いた日時を添えて同じキーに書くと、後の値だけが残る", async () => {
    const { notes } = setUp();

    const older = await notes.save("a", {
      value: { text: "older" },
      seen: null,
    });

    const seen = older._tag === "Saved" ? older.savedAt : "";

    expect(
      await notes.save("a", { value: { text: "latest" }, seen }),
    ).toMatchObject({
      _tag: "Saved",
    });
    expect(await notes.load("a")).toMatchObject({ value: { text: "latest" } });
  });

  test("添えた日時の後にほかのタブが書いていたら、書かずに Stale を返す", async () => {
    const { notes } = setUp();

    const other = await notes.save("a", {
      value: { text: "other tab" },
      seen: null,
    });

    expect(
      await notes.save("a", { value: { text: "idle tab" }, seen: null }),
    ).toEqual({
      _tag: "Stale",
    });
    expect(await notes.load("a")).toEqual({
      _tag: "Found",
      value: { text: "other tab" },
      savedAt: other._tag === "Saved" ? other.savedAt : "",
    });
  });

  test("同じ値を読んだ2つのタブが続けて書くと、後から書いたタブを Stale で断る", async () => {
    const { notes } = setUp();

    const first = await notes.save("a", {
      value: { text: "first" },
      seen: null,
    });

    const seen = first._tag === "Saved" ? first.savedAt : "";

    await notes.save("a", { value: { text: "other tab" }, seen });

    expect(
      await notes.save("a", { value: { text: "idle tab" }, seen }),
    ).toEqual({ _tag: "Stale" });
    expect(await notes.load("a")).toMatchObject({
      value: { text: "other tab" },
    });
  });

  test("読めない値が入っていたら、無いものとして書き換える", async () => {
    const { indexedDB, notes } = setUp();

    expect(await notes.load("a")).toEqual({ _tag: "Missing" }); // 先に DB を開き、テーブルを作る
    await putRaw(indexedDB, { key: "a", savedAt: "x", value: { text: 1 } });

    expect(
      await notes.save("a", { value: { text: "first" }, seen: "x" }),
    ).toEqual({
      _tag: "Stale",
    });
    expect(
      await notes.save("a", { value: { text: "first" }, seen: null }),
    ).toMatchObject({
      _tag: "Saved",
    });
    expect(await notes.load("a")).toMatchObject({ value: { text: "first" } });
  });

  test("書いた日時を添えて消すと、値が無くなり、また書ける", async () => {
    const { notes } = setUp();
    const written = await notes.save("a", { value: { text: "x" }, seen: null });

    expect(
      await notes.removeSeen(
        "a",
        written._tag === "Saved" ? written.savedAt : null,
      ),
    ).toEqual({ _tag: "Removed" });
    expect(await notes.load("a")).toEqual({ _tag: "Missing" });
    expect(
      await notes.save("a", { value: { text: "y" }, seen: null }),
    ).toMatchObject({ _tag: "Saved" });
  });

  test("添えた日時の後にほかのタブが書いていたら、消さずに残す", async () => {
    const { notes } = setUp();
    const first = await notes.save("a", { value: { text: "x" }, seen: null });
    const firstAt = first._tag === "Saved" ? first.savedAt : null;

    await notes.save("a", { value: { text: "other" }, seen: firstAt });
    expect(await notes.removeSeen("a", firstAt)).toEqual({ _tag: "Stale" });
    await notes.removeSeen("a", null);
    await notes.removeSeen("missing", null);

    expect(await notes.load("a")).toMatchObject({
      _tag: "Found",
      value: { text: "other" },
    });
  });

  test("書いていないキーは、まだ無いと返す", async () => {
    const { notes } = setUp();

    expect(await notes.load("a")).toEqual({ _tag: "Missing" });
  });

  test("形に合わない値は書かず、書けなかったと返す", async () => {
    const { notes } = setUp();

    const first = await notes.save("a", {
      value: { text: "first" },
      seen: null,
    });

    const seen = first._tag === "Saved" ? first.savedAt : null;

    expect(
      await notes.save("a", { value: { text: "too long text" }, seen }),
    ).toEqual({
      _tag: "Failed",
    });
    expect(await notes.load("a")).toMatchObject({ value: { text: "first" } });
  });

  test("形の違う値が入っていたら、読めなかったと返し、消さずに残す", async () => {
    const { indexedDB, notes } = setUp();

    await notes.save("a", { value: { text: "first" }, seen: null });
    await putRaw(indexedDB, { key: "a", savedAt: "x", value: { text: 1 } });
    await putRaw(indexedDB, { key: "b", value: { text: "no date" } });

    const loadBoth = async () => [await notes.load("a"), await notes.load("b")];

    for (const round of ["最初", "読み直し"]) {
      expect({ round, results: await loadBoth() }).toEqual({
        round,
        results: [{ _tag: "Failed" }, { _tag: "Failed" }],
      });
    }
  });

  test("IndexedDB が開けないときは、throw せず、失敗を返す", async () => {
    class BrokenFactory extends IDBFactory {
      override open(): never {
        throw new DOMException("denied", "SecurityError");
      }
    }

    const notes = openLocalDatabase({
      indexedDB: new BrokenFactory(),
      IDBKeyRange,
    }).table({ name: "articleBackups", schema: note });

    expect(
      await notes.save("a", { value: { text: "first" }, seen: null }),
    ).toEqual({
      _tag: "Failed",
    });
    expect(await notes.load("a")).toEqual({ _tag: "Failed" });
    expect(await notes.remove("a")).toEqual({ _tag: "Failed" });
    expect(await notes.removeSeen("a", null)).toEqual({ _tag: "Failed" });
  });
});
