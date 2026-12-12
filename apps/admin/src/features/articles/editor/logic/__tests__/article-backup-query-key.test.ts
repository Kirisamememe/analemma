import { describe, expect, test } from "bun:test";

import { articleBackupQueryKey } from "../article-backup-query-key";

import { articleQueryKey } from "@/features/articles/queries/article-query";

describe("ブラウザの書きかけの query のキー", () => {
  test("記事ごとに分かれ、同じ記事なら同じキーになる", () => {
    expect(articleBackupQueryKey("a")).toEqual(articleBackupQueryKey("a"));
    expect(articleBackupQueryKey("a")).not.toEqual(articleBackupQueryKey("b"));
  });

  test("同じ記事の、server の記事のキーとは重ならない", () => {
    expect(articleBackupQueryKey("a")[0]).toBe("local");
    expect(articleBackupQueryKey("a")).not.toEqual(articleQueryKey("a"));
  });
});
