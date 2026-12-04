import { describe, expect, test } from "bun:test";

import { fieldDefinitions } from "@analemma/contract";

import { canEditStoredContent } from "../stored-content";

const fields = fieldDefinitions.parse([
  { type: "text", key: "heading", label: "見出し" },
  {
    type: "select",
    key: "style",
    label: "表示",
    options: [
      { value: "plain", label: "標準" },
      { value: "wide", label: "広め" },
    ],
  },
]);

describe("canEditStoredContent", () => {
  test("中身が無いとき、互換性があるとき、必須の未入力だけがあるとき、定義に無いキーがあるときは編集できる", () => {
    expect(canEditStoredContent(fields, undefined)).toBe(true);
    expect(
      canEditStoredContent(fields, { heading: "案内", style: "plain" }),
    ).toBe(true);
    expect(canEditStoredContent(fields, {})).toBe(true);
    expect(
      canEditStoredContent(fields, {
        heading: "案内",
        style: "wide",
        legacy: 123,
      }),
    ).toBe(true);
  });

  test("選択肢に無い select の値や型の合わない保存済みの値があるときは編集できない", () => {
    expect(
      canEditStoredContent(fields, { heading: "案内", style: "compact" }),
    ).toBe(false);
    expect(canEditStoredContent(fields, { heading: 123, style: "plain" })).toBe(
      false,
    );
  });
});
