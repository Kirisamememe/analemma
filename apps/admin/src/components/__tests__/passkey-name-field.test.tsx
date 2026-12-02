import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { PasskeyNameField } from "@/components/passkey-name-field";
import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

describe("PasskeyNameField", () => {
  test("指定された場合は用途の補足と maxLength を持ち、文字数の上限を示すこと", () => {
    renderWithI18n(<PasskeyNameField maxLength={64} showDescription />, "ja");

    const field = screen.getByRole("textbox", {
      name: "パスキーの名前",
      description: "端末の名前など、パスキーを見分けるための名前（64文字まで）",
    });

    expect(field.getAttribute("maxlength")).toBe("64");
  });

  test("名前は必須で、訳の「必須」を添えること", () => {
    renderWithI18n(<PasskeyNameField />, "ja");

    expect(
      screen.getByRole<HTMLInputElement>("textbox", { name: "パスキーの名前" })
        .required,
    ).toBe(true);
    expect(screen.getByText("必須")).toBeDefined();
  });

  test("名前の変更では今の名前を表示し、用途の補足と maxLength を持たず文字数の上限を示すこと", () => {
    renderWithI18n(<PasskeyNameField defaultValue="MacBook" />, "ja");

    const field = screen.getByRole("textbox", {
      name: "パスキーの名前",
      description: "64文字まで",
    });

    expect(screen.getByDisplayValue("MacBook")).toBe(field);
    expect(field.getAttribute("maxlength")).toBeNull();
  });
});
