import { describe, expect, expectTypeOf, test } from "bun:test";
import { z } from "zod";

import { toContentSchema } from "../../kinds/to-content-schema";
import { type KindContent, defineKind } from "../define-kind";
import {
  group,
  repeat,
  optional,
  boolean,
  date,
  longText,
  number,
  text,
  url,
  select,
} from "../fields";

const about = defineKind({
  name: "about",
  label: "自己紹介",
  fields: {
    headline: text({ label: "見出し" }),
    bio: optional(longText({ label: "本文" })),
    age: optional(number({ label: "年" })),
    open: boolean({ label: "受付中" }),
    listed: boolean({ label: "一覧に出す", default: true }),
    born: optional(date({ label: "生まれた日" })),
    theme: select({
      label: "色",
      options: [
        { value: "light", label: "明るい" },
        { value: "dark", label: "暗い" },
      ],
    }),
    profile: optional(
      group({ label: "経歴", fields: { role: text({ label: "役割" }) } }),
    ),
    links: repeat({
      label: "リンク",
      fields: { name: text({ label: "名前" }), url: url({ label: "URL" }) },
    }),
  },
});

const links = (count: number) =>
  Array.from({ length: count }, () => ({
    name: "サイト",
    url: "https://example.com",
  }));

describe("種類の定義", () => {
  test("フィールドを書いた順のまま、CMS に送る定義にすること", () => {
    expect(about.definition).toEqual({
      name: "about",
      label: "自己紹介",
      fields: [
        { key: "headline", label: "見出し", type: "text", optional: false },
        { key: "bio", label: "本文", type: "longText", optional: true },
        { key: "age", label: "年", type: "number", optional: true },
        { key: "open", label: "受付中", type: "boolean", default: false },
        { key: "listed", label: "一覧に出す", type: "boolean", default: true },
        { key: "born", label: "生まれた日", type: "date", optional: true },
        {
          key: "theme",
          label: "色",
          type: "select",
          optional: false,
          options: [
            { value: "light", label: "明るい" },
            { value: "dark", label: "暗い" },
          ],
        },
        {
          key: "profile",
          label: "経歴",
          type: "group",
          optional: true,
          fields: [
            { key: "role", label: "役割", type: "text", optional: false },
          ],
        },
        {
          key: "links",
          label: "リンク",
          type: "repeat",
          optional: false,
          fields: [
            { key: "name", label: "名前", type: "text", optional: false },
            { key: "url", label: "URL", type: "url", optional: false },
          ],
        },
      ],
    });
  });

  test("定義から、中身の型を推論すること", () => {
    const expected = z.object({
      headline: z.string(),
      bio: z.string().optional(),
      age: z.number().optional(),
      open: z.boolean(),
      listed: z.boolean(),
      born: z.string().optional(),
      theme: z.enum(["light", "dark"]),
      profile: z.object({ role: z.string() }).optional(),
      links: z.array(z.object({ name: z.string(), url: z.string() })),
    });

    expectTypeOf<KindContent<typeof about>>().toEqualTypeOf<
      z.output<typeof expected>
    >();
  });

  test.each([
    {
      title: "すべての型の値",
      value: {
        headline: "こんにちは",
        bio: "1行目\n2行目",
        age: 30,
        open: true,
        born: "2000-01-01",
        theme: "dark",
        profile: { role: "デザイナー", old: 1 },
        links: [{ name: "サイト", url: "https://example.com" }],
        removed: "古い項目",
      },
    },
    {
      title: "必須のフィールドが無い値",
      value: { open: true, theme: "dark", links: [] },
    },
    {
      title: "真偽値のフィールドが無い値",
      value: { headline: "a", theme: "dark", links: [] },
    },
    {
      title: "真偽値のフィールドが null の値",
      value: { headline: "a", open: null, theme: "dark", links: [] },
    },
    {
      title: "選択肢に無い値",
      value: { headline: "a", open: true, theme: "blue", links: [] },
    },
    {
      title: "改行のあるテキスト",
      value: { headline: "a\nb", open: true, theme: "dark", links: [] },
    },
    {
      title: "http でない URL",
      value: {
        headline: "a",
        open: true,
        theme: "dark",
        links: [{ name: "a", url: "ftp://example.com" }],
      },
    },
    {
      title: "存在しない日付",
      value: {
        headline: "a",
        open: true,
        theme: "dark",
        born: "2026-02-30",
        links: [],
      },
    },
    {
      title: "repeat の要素が100件の値",
      value: { headline: "a", open: true, theme: "dark", links: links(100) },
    },
    {
      title: "repeat の要素が101件の値",
      value: { headline: "a", open: true, theme: "dark", links: links(101) },
    },
  ])(
    "$title を、CMS が定義から作るスキーマと同じように扱うこと",
    ({ value }) => {
      const cms = toContentSchema({
        fields: about.definition.fields,
        unknownKeys: "strip",
      }).safeParse(value);

      const site = about.content.safeParse(value);

      const actual: unknown = { success: site.success, data: site.data };

      expect(actual).toEqual({
        success: cms.success,
        data: cms.data,
      });
    },
  );

  test("フィールドの関数で作っていないスキーマは、フィールドに使えないこと", () => {
    expect(() =>
      defineKind({
        name: "raw",
        label: "生のスキーマ",
        fields: { title: z.string() },
      }),
    ).toThrow(
      "フィールドには、@analemma/client のフィールドの関数で作ったスキーマだけを使える",
    );
    expect(() =>
      defineKind({
        name: "refined",
        label: "絞ったスキーマ",
        fields: { title: text({ label: "見出し" }).min(3) },
      }),
    ).toThrow();
  });

  test("グループや繰り返しに渡したフィールドを後から書き換えても、CMS に送る定義と中身のスキーマが食い違わないこと", () => {
    const fields: Record<string, ReturnType<typeof text>> = {
      caption: text({ label: "説明" }),
    };

    const kind = defineKind({
      name: "gallery",
      label: "ギャラリー",
      fields: { items: repeat({ label: "画像", fields }) },
    });

    fields["caption"] = text({ label: "説明" }).min(3);

    expect(kind.content.safeParse({ items: [{ caption: "a" }] }).success).toBe(
      true,
    );
  });

  test("真偽値のフィールドは、optional で省けるようにできないこと", () => {
    expectTypeOf<
      Parameters<typeof optional<ReturnType<typeof boolean>>>[0]
    >().toBeNever();

    type TextOrBoolean = ReturnType<typeof text> | ReturnType<typeof boolean>;

    expectTypeOf<Parameters<typeof optional<TextOrBoolean>>[0]>().toBeNever();

    const schema: z.ZodType = boolean({ label: "受付中" });

    expect(() => optional(schema)).toThrow(
      "真偽値のフィールドには optional を指定できない。3つ目の状態が要るなら select を使う",
    );
  });

  test("symbol のキーのフィールドは、使えないこと", () => {
    expect(() =>
      defineKind({
        name: "about",
        label: "自己紹介",
        fields: { [Symbol("caption")]: text({ label: "説明" }) },
      }),
    ).toThrow("フィールドのキーには、symbol でなく文字列を使う");
  });

  test("CMS が断る名前の種類は、定義した時点で失敗すること", () => {
    expect(() =>
      defineKind({
        name: "About",
        label: "自己紹介",
        fields: {},
      }),
    ).toThrow();
    expect(() =>
      defineKind({
        name: "about",
        label: "自己紹介",
        fields: { "1st": text({ label: "見出し" }) },
      }),
    ).toThrow();
  });
});
