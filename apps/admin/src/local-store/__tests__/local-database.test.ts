import { describe, expect, test } from "bun:test";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";
import { z } from "zod";

import { openLocalDatabase } from "../local-database";
import { localTable } from "../local-table";

describe("ブラウザの中の DB", () => {
  test("閉じて開き直しても、前に書いた値を読める", async () => {
    const options = { indexedDB: new IDBFactory(), IDBKeyRange };
    const schema = z.string();
    const first = openLocalDatabase(options);

    await localTable(first, { name: "articleBackups", schema }).save("a", "x");
    first.close();

    const second = openLocalDatabase(options);

    expect(
      await localTable(second, { name: "articleBackups", schema }).load("a"),
    ).toMatchObject({ _tag: "Found", value: "x" });
  });
});
