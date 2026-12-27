import { describe, expect, test } from "bun:test";

import { fieldDefinitions } from "@analemma/contract";

import { createEditorValues, toFlatContent } from "../create-editor-values";

const name = { key: "name", label: "名前", type: "text" };
const flag = { key: "flag", label: "表示", type: "boolean" };

test("作成では slug とタイトルを空にし、編集では保存したページモジュールの値から始める", () => {
  const fields = fieldDefinitions.parse([
    { key: "hero", label: "紹介", type: "group", fields: [name] },
    { key: "rows", label: "行", type: "repeat", fields: [name] },
  ]);

  const created = createEditorValues(fields);

  const edited = createEditorValues(fields, {
    slug: "about",
    title: "紹介",
    content: { hero: { name: "Aoi" }, rows: [{ name: "A" }] },
  });

  const [row] = edited.values.items["rows"] ?? [];

  expect(created.values).toEqual({
    slug: "",
    title: "",
    content: { "hero/name": "" },
    items: { rows: [] },
  });
  expect(edited.values).toEqual({
    slug: "about",
    title: "紹介",
    content: { "hero/name": "Aoi", [`rows/${String(row)}/name`]: "A" },
    items: { rows: [String(row)] },
  });
  expect(edited.fields).toBe(fields);
});

describe("toFlatContent", () => {
  const fields = fieldDefinitions.parse([
    { type: "text", key: "title", label: "名前" },
    { type: "longText", key: "body", label: "本文" },
    { type: "number", key: "count", label: "件数" },
    flag,
    { ...flag, key: "pinned", default: true },
    { type: "date", key: "day", label: "日付" },
    { type: "url", key: "link", label: "URL" },
    { type: "image", key: "cover", label: "表紙" },
    { type: "articleCollection", key: "notes", label: "手記" },
    {
      type: "select",
      key: "color",
      label: "色",
      options: [{ value: "red", label: "赤" }],
    },
    { type: "group", key: "details", label: "詳細", fields: [flag] },
    { type: "repeat", key: "rows", label: "行", fields: [flag] },
  ]);

  const emptyContent = {
    title: "",
    body: "",
    count: null,
    flag: false,
    pinned: true,
    day: null,
    link: "",
    cover: null,
    notes: null,
    color: null,
    "details/flag": false,
  };

  test("新しいページモジュールでも、保存した値の無いページモジュールでも、入れ子を含め boolean を既定値にする", () => {
    const created = toFlatContent(fields);
    const empty = toFlatContent(fields, { content: {} });

    expect(created.content).toEqual(emptyContent);
    expect(created.items).toEqual({ rows: [] });
    expect(empty.content).toEqual(emptyContent);
    expect(empty.items).toEqual({ rows: [] });
  });

  test("contract のスキーマか select の選択肢に合わない保存した値は、未入力に戻し、boolean は既定値にする", () => {
    const flat = toFlatContent(fields, {
      content: {
        title: "見出し\n改行",
        body: "\u0000",
        count: "1",
        flag: 0,
        pinned: "true",
        day: "2025-02-29",
        link: "ftp://example.com",
        cover: "not-a-uuid",
        notes: "手記",
        color: "blue",
        details: [],
        rows: {},
      },
    });

    expect(flat.content).toEqual(emptyContent);
    expect(flat.items).toEqual({ rows: [] });
  });

  test("object でない repeat の要素は同じ位置に残し、boolean には既定値を使う", () => {
    const flat = toFlatContent(fields, {
      content: { rows: [null, [], "旧形式", { flag: true }] },
    });

    const ids = flat.items["rows"] ?? [];

    expect(new Set(ids).size).toBe(4);
    expect(ids.map((id) => flat.content[`rows/${id}/flag`])).toEqual([
      false,
      false,
      false,
      true,
    ]);
  });
});
