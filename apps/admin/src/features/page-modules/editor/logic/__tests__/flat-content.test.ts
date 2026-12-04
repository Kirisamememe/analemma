import { describe, expect, test } from "bun:test";

import {
  type PageModuleContent,
  fieldDefinitions,
  kindDefinition,
  pageModuleContent,
  toContentSchema,
} from "@analemma/contract";

import {
  toFlatContent,
  toPageModuleContent,
} from "@/features/page-modules/editor/logic/flat-content";

const title = { key: "title", type: "text", label: "見出し" };
const flag = { key: "flag", type: "boolean", label: "表示" };
const group = { key: "details", type: "group", label: "詳細", fields: [title] };
const repeat = { key: "rows", type: "repeat", label: "行", fields: [title] };

const makeIds = () => {
  let count = 0;

  return () => {
    count += 1;

    return `id-${String(count)}`;
  };
};

const isContent = (value: unknown): value is PageModuleContent =>
  pageModuleContent.safeParse(value).success;

// --------------------
// toFlatContent
// --------------------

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
    color: null,
    "details/flag": false,
  };

  test("新しいページモジュールでも、保存した値の無いページモジュールでも、入れ子を含め boolean を既定値にする", () => {
    const created = toFlatContent(fields, { nextId: makeIds() });
    const empty = toFlatContent(fields, { content: {}, nextId: makeIds() });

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
        color: "blue",
        details: [],
        rows: {},
      },
      nextId: makeIds(),
    });

    expect(flat.content).toEqual(emptyContent);
    expect(flat.items).toEqual({ rows: [] });
  });

  test("object でない repeat の要素は同じ位置に残し、boolean には既定値を使う", () => {
    const flat = toFlatContent(fields, {
      content: { rows: [null, [], "旧形式", { flag: true }] },
      nextId: makeIds(),
    });

    const ids = flat.items["rows"] ?? [];

    expect(ids).toEqual(["id-1", "id-2", "id-3", "id-4"]);
    expect(ids.map((id) => flat.content[`rows/${id}/flag`])).toEqual([
      false,
      false,
      false,
      true,
    ]);
  });
});

// --------------------
// toPageModuleContent
// --------------------

describe("toPageModuleContent", () => {
  test("空にした任意の項目をキーごと省く", () => {
    const fields = fieldDefinitions.parse([
      { ...title, optional: true },
      { key: "body", type: "longText", label: "本文", optional: true },
      { key: "count", type: "number", label: "件数", optional: true },
      { key: "day", type: "date", label: "日付", optional: true },
      { key: "link", type: "url", label: "URL", optional: true },
      { key: "cover", type: "image", label: "表紙", optional: true },
      {
        key: "color",
        type: "select",
        label: "色",
        options: [{ value: "red", label: "赤" }],
        optional: true,
      },
      { ...group, optional: true },
      { ...repeat, optional: true },
    ]);

    const saved = {
      title: "   ",
      body: "\n\t",
      count: 0,
      day: "2024-02-29",
      link: " https://example.com ",
      cover: "019affff-0000-7000-8000-000000000001",
      color: "red",
      details: { title: "旧" },
      rows: [{ title: "行" }],
    };

    const flat = toFlatContent(fields, { content: saved, nextId: makeIds() });

    expect(
      toPageModuleContent({ fields, unknownKeys: flat.unknownKeys }, flat),
    ).toEqual(saved);

    const cleared = {
      content: {
        title: "",
        body: "",
        count: null,
        day: null,
        link: "",
        cover: null,
        color: null,
        "details/title": "",
      },
      items: { rows: [] },
    };

    const content = toPageModuleContent({ fields }, cleared);
    expect(Object.keys(content)).toEqual([]);
    expect(
      toContentSchema({ fields, unknownKeys: "keep" }).safeParse(content)
        .success,
    ).toBe(true);
  });

  test("必須の group と repeat は空でも送り、未入力の必須の項目は server の検査が issue にする", () => {
    const fields = fieldDefinitions.parse([title, group, repeat]);
    const flat = toFlatContent(fields, { nextId: makeIds() });

    const content = toPageModuleContent(
      { fields, unknownKeys: flat.unknownKeys },
      flat,
    );

    expect(content).toEqual({ details: {}, rows: [] });

    const result = toContentSchema({ fields, unknownKeys: "keep" }).safeParse(
      content,
    );

    expect(result.error?.issues.map(({ path }) => path)).toEqual([
      ["title"],
      ["details", "title"],
    ]);
  });

  test("任意の group は boolean が既定値のままなら省き、既定値と違う値を選ぶと送る", () => {
    const fields = fieldDefinitions.parse([
      {
        ...group,
        optional: true,
        fields: [title, { ...flag, key: "pinned", default: true }, flag],
      },
    ]);

    const flat = toFlatContent(fields, { nextId: makeIds() });

    const content = toPageModuleContent(
      { fields, unknownKeys: flat.unknownKeys },
      flat,
    );

    expect(content).toStrictEqual({});
    expect(
      toContentSchema({ fields, unknownKeys: "keep" }).safeParse(content)
        .success,
    ).toBe(true);

    const select = (key: string, value: boolean) =>
      toPageModuleContent(
        { fields, unknownKeys: flat.unknownKeys },
        {
          ...flat,
          content: { ...flat.content, [`details/${key}`]: value },
        },
      );

    expect(select("flag", true)).toEqual({
      details: { flag: true, pinned: true },
    });
    expect(select("pinned", false)).toEqual({
      details: { flag: false, pinned: false },
    });
  });

  test("必須の group には、boolean の既定値を入れて送る", () => {
    const fields = fieldDefinitions.parse([
      { ...group, fields: [flag, { ...flag, key: "pinned", default: true }] },
    ]);

    const flat = toFlatContent(fields, { nextId: makeIds() });

    expect(
      toPageModuleContent({ fields, unknownKeys: flat.unknownKeys }, flat),
    ).toEqual({
      details: { flag: false, pinned: true },
    });
  });

  test("任意の group の中に空の必須の group・repeat があるだけなら省く", () => {
    const fields = fieldDefinitions.parse([
      {
        ...group,
        optional: true,
        fields: [group, repeat, flag],
      },
    ]);

    const send = (content: PageModuleContent) => {
      const flat = toFlatContent(fields, { content, nextId: makeIds() });

      return toPageModuleContent(
        { fields, unknownKeys: flat.unknownKeys },
        flat,
      );
    };

    expect(send({ details: { details: {}, rows: [] } })).toEqual({});
    expect(send({ details: { flag: true } })).toEqual({
      details: { flag: true, details: {}, rows: [] },
    });
    expect(send({ details: { rows: [{}] } })).toEqual({
      details: { flag: false, details: {}, rows: [{}] },
    });
    expect(send({ details: { old: null } })).toEqual({
      details: { old: null, flag: false, details: {}, rows: [] },
    });
  });

  test("定義に無いキーと __proto__ を入れ子の各段で保ち、prototype を書き換えない", () => {
    const fields = fieldDefinitions.parse([
      { ...group, optional: true },
      { ...repeat, fields: [group] },
    ]);

    const saved: unknown = JSON.parse(
      '{"__proto__":{"old":1},"details":{"__proto__":{"old":2}},"rows":[{"__proto__":{"old":3},"details":{"__proto__":{"old":4}}}]}',
    );

    if (!isContent(saved)) {
      throw new Error("ページモジュールの中身を読み取れない");
    }

    const flat = toFlatContent(fields, { content: saved, nextId: makeIds() });

    const content = toPageModuleContent(
      { fields, unknownKeys: flat.unknownKeys },
      flat,
    );

    const rootUnknown = flat.unknownKeys.get("");
    expect(content).toStrictEqual(saved);
    expect(
      rootUnknown !== undefined && Object.hasOwn(rootUnknown, "__proto__"),
    ).toBe(true);
    expect(Object.getPrototypeOf(rootUnknown)).toBe(Object.prototype);
    expect(Object.getPrototypeOf(content)).toBe(Object.prototype);
  });

  test("各段の定義に無いキーを保ち、repeat の並べ替え・追加・削除を反映する", () => {
    const name = { key: "name", label: "名前", type: "text" };

    const fields = fieldDefinitions.parse([
      { key: "hero", label: "紹介", type: "group", fields: [name] },
      { key: "rows", label: "行", type: "repeat", fields: [name] },
    ]);

    const flat = toFlatContent(fields, {
      content: {
        old: 1,
        hero: { other: false },
        rows: [
          { name: "A", extra: 1 },
          { name: "B", extra: 2 },
          { name: "C", extra: 3 },
        ],
      },
      nextId: makeIds(),
    });

    const [first, , last] = flat.items["rows"] ?? [];

    if (first === undefined || last === undefined) {
      throw new Error("行が足りません");
    }

    flat.items["rows"] = [last, "new", first];
    flat.content["rows/new/name"] = "追加";
    flat.content[`rows/${last}/name`] = "変更";

    expect(
      toPageModuleContent({ fields, unknownKeys: flat.unknownKeys }, flat),
    ).toEqual({
      old: 1,
      hero: { other: false },
      rows: [
        { name: "変更", extra: 3 },
        { name: "追加" },
        { name: "A", extra: 1 },
      ],
    });
  });

  test("上限の3段の種類の定義で、送った中身からフラットな値を作り直せる", () => {
    const { fields } = kindDefinition.parse({
      name: "article",
      label: "記事",
      fields: [{ ...repeat, fields: [group] }],
    });

    const saved = {
      rows: [
        {
          old: { heading: true },
          details: { title: "本文", old: [1, false] },
        },
      ],
    };

    const firstFlat = toFlatContent(fields, {
      content: saved,
      nextId: makeIds(),
    });

    const first = toPageModuleContent(
      { fields, unknownKeys: firstFlat.unknownKeys },
      firstFlat,
    );

    expect(first).toStrictEqual(saved);
    expect(
      toContentSchema({ fields, unknownKeys: "keep" }).parse(first),
    ).toEqual(saved);

    const secondFlat = toFlatContent(fields, {
      content: first,
      nextId: makeIds(),
    });

    expect(
      toPageModuleContent(
        { fields, unknownKeys: secondFlat.unknownKeys },
        secondFlat,
      ),
    ).toStrictEqual(saved);
  });
});
