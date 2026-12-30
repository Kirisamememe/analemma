import { expect, test } from "bun:test";

import {
  formatTagUsage,
  totalUsage,
} from "@/features/tags/logic/format-tag-usage";
import { createI18n } from "@/i18n/create-i18n";

const { t } = createI18n("ja");

test("使っているものの件数だけを決まった順でつなぎ、どこにも使っていなければ未使用と出す", () => {
  expect(formatTagUsage(t, { images: 5, articles: 3, pageModules: 1 })).toBe(
    "画像 5・記事 3・ページモジュール 1",
  );
  expect(formatTagUsage(t, { images: 0, articles: 2, pageModules: 0 })).toBe(
    "記事 2",
  );
  expect(formatTagUsage(t, { images: 0, articles: 0, pageModules: 0 })).toBe(
    "未使用",
  );
});

test("素材とページモジュールの件数をすべて足す", () => {
  expect(totalUsage({ images: 5, articles: 3, pageModules: 1 })).toBe(9);
});
