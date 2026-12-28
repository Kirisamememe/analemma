import { expect, test } from "bun:test";

import { fieldDefinitions } from "@analemma/contract";

import { createEditorValues } from "../../create-editor-values";
import { toSaveInput } from "../save-input";

test("slug とタイトルに、未入力を省いて定義に無いキーを残した中身を添える", () => {
  const { values, ...base } = createEditorValues(
    fieldDefinitions.parse([
      { type: "text", key: "lead", label: "リード文", optional: true },
      { type: "number", key: "since", label: "年" },
    ]),
    { slug: "about", title: "紹介", content: { legacy: 1, since: 2014 } },
  );

  expect(toSaveInput(base, { ...values, title: "自己紹介" })).toEqual({
    slug: "about",
    title: "自己紹介",
    content: { legacy: 1, since: 2014 },
  });
});
