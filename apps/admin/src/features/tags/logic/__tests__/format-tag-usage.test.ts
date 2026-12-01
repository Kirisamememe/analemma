import { expect, test } from "bun:test";

import { formatTagUsage } from "@/features/tags/logic/format-tag-usage";

test("1件以上の素材の型だけを区切りでつなぎ、すべて0件なら未使用を返す", () => {
  expect(
    formatTagUsage({
      entries: [
        { label: "記事 3", count: 3 },
        { label: "画像 5", count: 5 },
      ],
      separator: "・",
      unusedLabel: "未使用",
    }),
  ).toBe("記事 3・画像 5");

  expect(
    formatTagUsage({
      entries: [
        { label: "記事 0", count: 0 },
        { label: "画像 2", count: 2 },
      ],
      separator: "・",
      unusedLabel: "未使用",
    }),
  ).toBe("画像 2");

  expect(
    formatTagUsage({
      entries: [{ label: "画像 0", count: 0 }],
      separator: "・",
      unusedLabel: "未使用",
    }),
  ).toBe("未使用");
});
