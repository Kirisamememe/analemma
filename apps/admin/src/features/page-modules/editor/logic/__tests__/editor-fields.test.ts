import { describe, expect, test } from "bun:test";

import { fieldDefinitions } from "@analemma/contract";

import { sameFieldDefinitions } from "../editor-fields";

const first = fieldDefinitions.parse([
  { type: "text", key: "name", label: "名前" },
]);

const sameValue = fieldDefinitions.parse([
  { type: "text", key: "name", label: "名前" },
]);

const second = fieldDefinitions.parse([
  { type: "text", key: "title", label: "見出し" },
]);

describe("sameFieldDefinitions", () => {
  test("同じ参照なら true を返す", () => {
    expect(sameFieldDefinitions(first, first)).toBe(true);
  });

  test("別の参照でも内容が同じなら true を返す", () => {
    expect(sameFieldDefinitions(first, sameValue)).toBe(true);
  });

  test("内容が違えば false を返す", () => {
    expect(sameFieldDefinitions(first, second)).toBe(false);
  });
});
