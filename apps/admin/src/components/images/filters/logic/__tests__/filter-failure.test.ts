import { expect, test } from "bun:test";

import { filterFailure } from "../filter-failure";

import type { ApiQueryResult } from "@/api/server-state/server-state";

const loaded: ApiQueryResult<unknown> = { _tag: "Loaded", data: undefined };
const loading: ApiQueryResult<unknown> = { _tag: "Loading" };

const failed = (isRetrying = false) => {
  const calls = { count: 0 };

  const query: ApiQueryResult<unknown> = {
    _tag: "Failed",
    isRetrying,
    retry: () => {
      calls.count += 1;
    },
  };

  return { query, calls };
};

test("どちらも読み込めていれば、読み込み中でも、失敗として扱わない", () => {
  expect(filterFailure(loaded, loaded)).toBeUndefined();
  expect(filterFailure(loading, loaded)).toBeUndefined();
  expect(filterFailure(loaded, loading)).toBeUndefined();
});

test("枚数の集計だけを読み込めなかったら、タグの失敗とは区別し、集計だけを取り直す", () => {
  const counts = failed();
  const failure = filterFailure(loaded, counts.query);

  expect(failure?.tags).toBe(false);

  failure?.retry();

  expect(counts.calls.count).toBe(1);
});

test("タグも枚数も読み込めなかったら、タグの失敗として伝え、1回の操作で両方を取り直す", () => {
  const tags = failed();
  const counts = failed();
  const failure = filterFailure(tags.query, counts.query);

  expect(failure?.tags).toBe(true);

  failure?.retry();

  expect(tags.calls.count).toBe(1);
  expect(counts.calls.count).toBe(1);
});

test("読み込めなかった取得のどれかを取り直している間は、取り直し中として扱う", () => {
  expect(filterFailure(failed().query, failed(true).query)?.isRetrying).toBe(
    true,
  );
  expect(filterFailure(failed().query, failed().query)?.isRetrying).toBe(false);
  expect(filterFailure(failed(true).query, loaded)?.isRetrying).toBe(true);
});
