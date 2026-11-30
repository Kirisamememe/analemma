import { expect, test } from "bun:test";
import type { ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { useDateDraft } from "@analemma/ui/primitives/form-fields/date/hooks/use-date-draft";

const usesCompilerCache = (code: unknown): boolean =>
  /\b_c\(\d+\)/v.test(String(code)); // コンパイラが関数の先頭に足す、キャッシュの確保

const NotCompiled = ({ label }: Record<"label", string>): ReactNode => (
  <Button>{label}</Button>
);

test("テストが読み込む ui の部品と hook は、React Compiler が変換した後のコード", () => {
  expect(usesCompilerCache(Button)).toBe(true);
  expect(usesCompilerCache(useDateDraft)).toBe(true);
});

test("テストの部品は、React Compiler で変換しない", () => {
  expect(usesCompilerCache(NotCompiled)).toBe(false);
});
