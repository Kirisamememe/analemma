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

describe("ブラウザの中の表", () => {
  test("書いた値と日時を、そのまま読める", async () => {
    const { notes } = setUp();
    const written = await notes.save("a", { text: "first" });
    const read = await notes.load("a");

    expect(read).toMatchObject({ _tag: "Found", value: { text: "first" } });
    expect(written).toEqual({
      _tag: "Saved",
      savedAt: read._tag === "Found" ? read.savedAt : "",
    });
  });

  test("別のキーの値は、混ざらない", async () => {
    const { notes } = setUp();

    await notes.save("a", { text: "first" });
    await notes.save("b", { text: "second" });

    expect(await notes.load("a")).toMatchObject({ value: { text: "first" } });
    expect(await notes.load("b")).toMatchObject({ value: { text: "second" } });
  });

  test("同じキーに2回書くと、後の値だけが残る", async () => {
    const { notes } = setUp();

    await notes.save("a", { text: "older" });
    await notes.save("a", { text: "latest" });

    expect(await notes.load("a")).toMatchObject({ value: { text: "latest" } });
  });

  test("書いていないキーは、まだ無いと返す", async () => {
    const { notes } = setUp();

    expect(await notes.load("a")).toEqual({ _tag: "Missing" });
  });

  test("形に合わない値は書かず、書けなかったと返す", async () => {
    const { notes } = setUp();

    await notes.save("a", { text: "first" });

    expect(await notes.save("a", { text: "too long text" })).toEqual({
      _tag: "Failed",
    });
    expect(await notes.load("a")).toMatchObject({ value: { text: "first" } });
  });

  test("形の違う値が入っていたら、読めなかったと返し、消さずに残す", async () => {
    const { indexedDB, notes } = setUp();

    await notes.save("a", { text: "first" });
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

    expect(await notes.save("a", { text: "first" })).toEqual({
      _tag: "Failed",
    });
    expect(await notes.load("a")).toEqual({ _tag: "Failed" });
  });
});
