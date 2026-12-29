import { expect, test } from "bun:test";

import {
  describeChange,
  nameChange,
} from "@/features/page-modules/editor/changes/logic/describe-change";
import { createI18n } from "@/i18n/create-i18n";

const { t } = createI18n("ja");

test("slug とタイトルは、その欄のラベルにする", () => {
  expect(
    ["slug", "title"].map((name) => describeChange({ name, steps: [] }, t)),
  ).toEqual(["slug", "タイトル"]);
});

test("中身のフィールドは、外側のまとまりから要素の位置も付けて並べる", () => {
  expect(
    describeChange(
      {
        name: "content.profile/accounts/a/url",
        steps: [
          { label: "プロフィール" },
          { label: "アカウント", position: 1 },
          { label: "URL" },
        ],
      },
      t,
    ),
  ).toBe("プロフィール / アカウント 1 / URL");
});

test("外側のまとまりとフィールドの名前を分け、最上位のフィールドではまとまりを空にする", () => {
  expect(nameChange({ name: "slug", steps: [] }, t)).toEqual({
    group: "",
    label: "slug",
  });
  expect(
    nameChange({ name: "content.lead", steps: [{ label: "リード文" }] }, t),
  ).toEqual({ group: "", label: "リード文" });
  expect(
    nameChange(
      {
        name: "content.accounts/a/url",
        steps: [{ label: "アカウント", position: 1 }, { label: "URL" }],
      },
      t,
    ),
  ).toEqual({ group: "アカウント 1 / ", label: "URL" });
});
