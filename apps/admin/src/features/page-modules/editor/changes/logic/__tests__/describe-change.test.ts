import { expect, test } from "bun:test";

import { describeChange } from "@/features/page-modules/editor/changes/logic/describe-change";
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
