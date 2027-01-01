import { describe, expect, test } from "bun:test";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";
import { z } from "zod";

import { openLocalDatabase } from "../local-database";

describe("IndexedDB の DB", () => {
  test("閉じて開き直しても、前に書いた値を読める", async () => {
    const options = { indexedDB: new IDBFactory(), IDBKeyRange };
    const table = { name: "articleBackups", schema: z.string() } as const;
    const first = openLocalDatabase(options);

    await first.table(table).save("a", { value: "x", seen: null });
    first.close();

    expect(
      await openLocalDatabase(options).table(table).load("a"),
    ).toMatchObject({ _tag: "Found", value: "x" });
  });
});
