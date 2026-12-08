import { describe, expect, test } from "bun:test";

import { createInfoFields, type InfoFormValues } from "../info-fields";

const HELD = {
  datetime: "2026-12-01T09:00:00+09:00",
  coverImageId: null,
};

/** 値を覚えるだけの、作り物のフォーム。 */
const createFakeForm = (initial: InfoFormValues) => {
  let values = initial;

  return {
    values: () => values,
    setTitle: (title: string) => {
      values = { ...values, title };
    },
  };
};

describe("createInfoFields", () => {
  test("フォームの欄と、まだ欄の無い項目をまとめて読む", () => {
    const form = createFakeForm({ title: "冬の朝", slug: "", summary: "霧" });
    const fields = createInfoFields(form, HELD);

    expect(fields.read()).toEqual({
      title: "冬の朝",
      slug: "",
      summary: "霧",
      ...HELD,
    });
  });

  test("タイトルの欄に打った文字は本文に書き、本文の H1 から写した文字は本文に書き戻さない", () => {
    const written: string[] = [];

    const writeHeading = (title: string): void => {
      written.push(title);
    };

    const form = createFakeForm({ title: "", slug: "", summary: "" });

    const fields = createInfoFields(
      {
        values: form.values,
        setTitle: (title) => {
          form.setTitle(title);
          fields.inputTitle(title, writeHeading); // フォームは、書き換えた欄の変更を同じ流れで知らせる
        },
      },
      HELD,
    );

    fields.writeTitle("本文の H1");
    fields.inputTitle("打ったタイトル", writeHeading);

    expect(fields.read().title).toBe("本文の H1");
    expect(written).toEqual(["打ったタイトル"]);
  });
});
