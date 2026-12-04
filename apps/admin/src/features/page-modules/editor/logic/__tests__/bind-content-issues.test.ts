import { describe, expect, test } from "bun:test";

import {
  type FieldDefinition,
  contentIssues,
  fieldDefinitions,
  toContentSchema,
} from "@analemma/contract";

import { bindContentIssues } from "@/features/page-modules/editor/logic/bind-content-issues";
import {
  toFlatContent,
  toPageModuleContent,
} from "@/features/page-modules/editor/logic/flat-content";

const title = { key: "title", type: "text", label: "見出し" };
const group = { key: "details", type: "group", label: "詳細", fields: [title] };
const repeat = { key: "rows", type: "repeat", label: "行", fields: [group] };
const fields = fieldDefinitions.parse([title, group, repeat]);

const makeIds = () => {
  let count = 0;

  return () => {
    count += 1;

    return `id-${String(count)}`;
  };
};

const issuesFor = (
  definitions: readonly FieldDefinition[],
  content: unknown,
) => {
  const result = toContentSchema({
    fields: definitions,
    unknownKeys: "keep",
  }).safeParse(content);

  if (result.success) throw new Error("中身が検査を通った");

  return contentIssues.parse(result.error.issues);
};

describe("bindContentIssues", () => {
  test("並べ替えて送った repeat の添え字を、そのときの要素の ID に置き換える", () => {
    const flat = toFlatContent(fields, {
      content: {
        title: "表紙",
        details: {},
        rows: [{ details: {} }, { details: { title: "末尾" } }],
      },
      nextId: makeIds(),
    });

    const ids = flat.items["rows"] ?? [];

    if (ids[0] === undefined) throw new Error("repeat の先頭に要素が無い");

    const submitted = {
      ...flat,
      items: { ...flat.items, rows: ids.toReversed() },
    };

    const issues = issuesFor(
      fields,
      toPageModuleContent({ fields, unknownKeys: flat.unknownKeys }, submitted),
    );

    expect(issues.map(({ path }) => path)).toEqual([
      ["details", "title"],
      ["rows", 1, "details", "title"],
    ]);

    const result = bindContentIssues(
      { fields, items: submitted.items },
      issues,
    );

    expect(result.bound.map(({ location }) => location)).toEqual([
      ["details", "title"],
      ["rows", ids[0], "details", "title"],
    ]);
    expect(result.bound.map(({ issue }) => issue)).toEqual(issues);
    expect(result.unbound).toEqual([]);
  });

  test("group・repeat・repeat の要素を指す issue はその場所に結ぶ", () => {
    const flat = toFlatContent(fields, {
      content: { rows: [{}] },
      nextId: makeIds(),
    });

    const ids = flat.items["rows"] ?? [];

    if (ids[0] === undefined) throw new Error("repeat の先頭に要素が無い");

    const issues = [
      ...issuesFor(fields, { title: "本文" }),
      ...issuesFor(fields, {
        title: "本文",
        details: { title: "詳細" },
        rows: [null],
      }),
    ];

    const result = bindContentIssues({ fields, items: flat.items }, issues);
    expect(result.bound.map(({ location }) => location)).toEqual([
      ["details"],
      ["rows"],
      ["rows", ids[0]],
    ]);
    expect(result.bound.map(({ issue }) => issue)).toEqual(issues);
    expect(result.unbound).toEqual([]);
  });

  test("入れ子の repeat と画像の項目の issue を正しく結ぶ", () => {
    const nestedFields = fieldDefinitions.parse([
      {
        key: "sections",
        type: "repeat",
        label: "節",
        fields: [
          {
            key: "photos",
            type: "repeat",
            label: "写真",
            fields: [{ key: "cover", type: "image", label: "表紙" }],
          },
        ],
      },
    ]);

    const flat = toFlatContent(nestedFields, {
      content: { sections: [{ photos: [{}] }] },
      nextId: makeIds(),
    });

    const [sectionId] = flat.items["sections"] ?? [];
    const [photoId] = flat.items[`sections/${String(sectionId)}/photos`] ?? [];

    const issues = issuesFor(
      nestedFields,
      toPageModuleContent(
        { fields: nestedFields, unknownKeys: flat.unknownKeys },
        flat,
      ),
    );

    const result = bindContentIssues(
      { fields: nestedFields, items: flat.items },
      issues,
    );

    const [first] = issues;

    if (first === undefined) throw new Error("issue がありません");

    expect(result.bound).toEqual([
      {
        location: [
          "sections",
          String(sectionId),
          "photos",
          String(photoId),
          "cover",
        ],
        image: true,
        issue: first,
      },
    ]);
    expect(result.unbound).toEqual([]);
  });

  test("送ったフォームに結べる issue と結べない issue を、それぞれ元の順で返す", () => {
    const flat = toFlatContent(fields, { nextId: makeIds() });

    const otherFields = fieldDefinitions.parse([
      { ...group, key: "old" },
      { ...group, key: "title" },
      { ...repeat, key: "details" },
      { ...group, key: "rows" },
    ]);

    const unbound = [
      ...issuesFor(fields, null),
      ...issuesFor(otherFields, { title: {}, details: [null], rows: {} }),
      ...issuesFor(fields, {
        title: "本文",
        details: { title: "詳細" },
        rows: [{}],
      }),
    ];

    const bound = issuesFor(fields, { details: {}, rows: [] });
    const issues = [...unbound, ...bound];
    expect(unbound.map(({ path }) => path)).toEqual([
      [],
      ["old"],
      ["title", "title"],
      ["details", 0],
      ["rows", "title"],
      ["rows", 0, "details"],
    ]);
    const result = bindContentIssues({ fields, items: flat.items }, issues);
    expect(result.bound.map(({ location }) => location)).toEqual([
      ["title"],
      ["details", "title"],
    ]);
    expect(result.bound.map(({ issue }) => issue)).toEqual(bound);
    expect(result.unbound).toEqual(unbound);
  });
});
