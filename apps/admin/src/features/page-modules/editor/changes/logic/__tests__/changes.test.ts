import { describe, expect, test } from "bun:test";

import { fieldDefinitions } from "@analemma/contract";

import { collectChanges } from "@/features/page-modules/editor/changes/logic/changes";
import type { EditorValues } from "@/features/page-modules/editor/logic/flat-content";

const name = { type: "text", key: "name", label: "名前" };

const fields = fieldDefinitions.parse([
  { type: "text", key: "lead", label: "リード文" },
  { type: "number", key: "since", label: "年", optional: true },
  {
    type: "group",
    key: "profile",
    label: "プロフィール",
    fields: [
      {
        type: "repeat",
        key: "accounts",
        label: "アカウント",
        fields: [
          name,
          { type: "repeat", key: "links", label: "リンク", fields: [name] },
        ],
      },
    ],
  },
]);

const ACCOUNTS = "profile/accounts";

const saved: EditorValues = {
  slug: "about",
  title: "紹介",
  content: {
    lead: "はじめに",
    since: null,
    [`${ACCOUNTS}/a/name`]: "A",
    [`${ACCOUNTS}/b/name`]: "B",
    [`${ACCOUNTS}/b/links/x/name`]: "X",
  },
  items: {
    [ACCOUNTS]: ["a", "b"],
    [`${ACCOUNTS}/a/links`]: [],
    [`${ACCOUNTS}/b/links`]: ["x"],
  },
};

const changesOf = (current: Partial<EditorValues>) =>
  collectChanges(fields, { saved, current: { ...saved, ...current } }).map(
    ({ name: place, steps }) => ({
      place,
      steps: steps.map(({ label, position }) =>
        position === undefined ? label : `${label} ${String(position)}`,
      ),
    }),
  );

describe("collectChanges", () => {
  test("値が同じなら、作り直した値でも変更に数えない", () => {
    expect(changesOf(structuredClone(saved))).toEqual([]);
  });

  test("変えたフィールドを、slug・タイトル・定義の順に並べる", () => {
    expect(
      changesOf({
        slug: "about-2",
        title: "自己紹介",
        content: { ...saved.content, since: 2014, lead: "" },
      }).map(({ place }) => place),
    ).toEqual(["slug", "title", "content.lead", "content.since"]);
  });

  test("repeat の要素の中の変更は、要素の位置を付けて示す", () => {
    expect(
      changesOf({
        content: { ...saved.content, [`${ACCOUNTS}/b/links/x/name`]: "Y" },
      }),
    ).toEqual([
      {
        place: `content.${ACCOUNTS}/b/links/x/name`,
        steps: ["プロフィール", "アカウント 2", "リンク 1", "名前"],
      },
    ]);
  });

  test("要素を足す・動かす・外すと、中の変更も含めて repeat の全体を1つに数える", () => {
    const whole = [
      { place: `content.${ACCOUNTS}`, steps: ["プロフィール", "アカウント"] },
    ];

    const content = { ...saved.content, [`${ACCOUNTS}/a/name`]: "C" };

    for (const ids of [["a", "b", "c"], ["b", "a"], ["a"]]) {
      expect(
        changesOf({ content, items: { ...saved.items, [ACCOUNTS]: ids } }),
      ).toEqual(whole);
    }
  });
});
