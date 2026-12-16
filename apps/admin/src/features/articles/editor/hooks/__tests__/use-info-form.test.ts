import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { useInfoForm } from "../use-info-form";

import type { ArticleContent } from "@/features/articles/logic/article-content";

afterEach(cleanup);

const IMAGE_ID = "019c0000-0000-7000-8000-000000000001";

const ARTICLE: ArticleContent = {
  slug: "winter-morning",
  title: "冬の朝",
  datetime: "2026-12-08T00:00:00.000Z",
  coverImageId: null,
  summary: null,
  body: "# 冬の朝\n\n書き始め",
};

test("開いた記事の値を欄に入れ、欄の値をそのまま読む", () => {
  const { result } = renderHook(() => useInfoForm(ARTICLE));

  expect(result.current.form.state.values).toEqual({
    title: "冬の朝",
    slug: "winter-morning",
    datetime: "2026-12-08T00:00:00.000Z",
    coverImageId: null,
    summary: "",
  });

  expect(result.current.fields.read()).toEqual({
    title: "冬の朝",
    slug: "winter-morning",
    summary: "",
    datetime: "2026-12-08T00:00:00.000Z",
    coverImageId: null,
  });
});

test("本文の H1 から書いたタイトルを、欄の値にする", () => {
  const { result } = renderHook(() => useInfoForm(ARTICLE));

  act(() => {
    result.current.fields.writeTitle("冬の夜");
  });

  expect(result.current.form.state.values.title).toBe("冬の夜");
  expect(result.current.fields.read().title).toBe("冬の夜");
});

test("選んだカバーの画像を、欄の値として読む", () => {
  const { result } = renderHook(() => useInfoForm(ARTICLE));

  act(() => {
    result.current.form.setFieldValue("coverImageId", IMAGE_ID);
  });

  expect(result.current.fields.read().coverImageId).toBe(IMAGE_ID);
});

test("本文の H1 からタイトルを書いたら、タイトルの欄の誤りだけを消す", () => {
  const { result } = renderHook(() => useInfoForm(ARTICLE));

  act(() => {
    result.current.problems.replace({
      title: "タイトルの誤り",
      slug: "slug の誤り",
    });
    result.current.fields.writeTitle("冬の夜");
  });

  expect(result.current.problems.get("title")).toBeUndefined();
  expect(result.current.problems.get("slug")).toBe("slug の誤り");
});

test("日時が入力の途中のときだけ、日時を空にする", () => {
  const { result } = renderHook(() => useInfoForm(ARTICLE));

  act(() => {
    result.current.clearPartialDatetime();
  });
  expect(result.current.fields.read().datetime).toBe(ARTICLE.datetime);

  act(() => {
    result.current.uncommittedInputs.set("datetime", true);
    result.current.clearPartialDatetime();
  });
  expect(result.current.fields.read().datetime).toBeNull();
});

test("記事を読み直しても、欄に打った値を開いたときの値に戻さない", () => {
  const { result, rerender } = renderHook(
    ({ article }) => useInfoForm(article),
    { initialProps: { article: ARTICLE } },
  );

  act(() => {
    result.current.form.setFieldValue("slug", "winter-night");
  });

  rerender({ article: { ...ARTICLE, slug: "winter-evening" } });

  expect(result.current.form.state.values.slug).toBe("winter-night");
  expect(result.current.fields.read().slug).toBe("winter-night");
});
