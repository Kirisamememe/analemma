import { cleanup } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { TextArea } from "@analemma/ui/primitives/form-fields/text-area";
import { TextField } from "@analemma/ui/primitives/form-fields/text-field";

import { findMispunctuatedFieldGuides } from "../../../../test-setup/field-guide";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

test("ガイドだけを調べ、同じ入力欄の入力例とエラーの句点を許す", () => {
  renderWithI18n(
    <TextField
      name="title"
      label="タイトル"
      placeholder="朝霧の湖。"
      description="200文字まで。"
      errorMessage="長すぎます。200文字以内で入力してください。"
    />,
    "ja",
  );
  expect(findMispunctuatedFieldGuides(document.body, "ja")).toEqual([
    "200文字まで。",
  ]);
});

test("2文以上のガイドでは、最後の文にも句点を求める", () => {
  renderWithI18n(
    <>
      <TextField
        name="name"
        label="名前"
        description="半角の英数字で入力してください。200文字まで"
      />
      <TextField
        name="slug"
        label="slug"
        description="半角の英数字で入力してください。200文字までです。"
      />
    </>,
    "ja",
  );
  expect(findMispunctuatedFieldGuides(document.body, "ja")).toEqual([
    "半角の英数字で入力してください。200文字まで",
  ]);
});

test("英語のガイドではピリオドを許す", () => {
  renderWithI18n(
    <TextArea
      name="description"
      label="Description"
      description="Enter up to 5,000 characters."
    />,
    "en",
  );
  expect(findMispunctuatedFieldGuides(document.body, "en")).toEqual([]);
});
