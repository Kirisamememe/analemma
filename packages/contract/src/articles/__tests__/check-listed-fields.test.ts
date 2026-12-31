import { describe, expect, test } from "bun:test";

import { checkListedFields } from "../check-listed-fields";

const complete = {
  slug: "winter-morning",
  title: "冬の朝",
  datetime: "2026-12-05T10:00:00+09:00",
};

describe("checkListedFields", () => {
  test("そろって形の合う slug・タイトル・日時は、確かめた値を返すこと", () => {
    expect(checkListedFields(complete)).toEqual({
      _tag: "Complete",
      values: complete,
    });
  });

  test("足りないプロパティを、slug・タイトル・日時の順に返すこと", () => {
    expect(
      checkListedFields({ datetime: null, title: null, slug: null }),
    ).toEqual({ _tag: "Incomplete", fields: ["slug", "title", "datetime"] });
  });

  test("公開中・非公開の記事の形に合わない値も、足りないプロパティに数えること", () => {
    for (const slug of ["Bad_Slug", "my-", "改行\nあり"]) {
      expect(checkListedFields({ ...complete, slug })).toEqual({
        _tag: "Incomplete",
        fields: ["slug"],
      });
    }

    expect(
      checkListedFields({ ...complete, title: "   ", datetime: "2026-12-05" }),
    ).toEqual({ _tag: "Incomplete", fields: ["title", "datetime"] });
  });
});
