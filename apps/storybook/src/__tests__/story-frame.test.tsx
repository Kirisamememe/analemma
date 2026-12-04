import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import { StoryFrame } from "../../.storybook/story-frame";

import { LOCALE_STORAGE_KEY } from "@/preferences/storage-keys";

afterEach(() => {
  cleanup();
  document.documentElement.lang = "";
  delete document.documentElement.dataset["theme"];
  localStorage.removeItem(LOCALE_STORAGE_KEY);
});

const StoryCounter = (): ReactNode => {
  const { t } = useTranslation();
  const [count, setCount] = useState(0);

  return (
    <button
      onClick={() => {
        setCount(count + 1);
      }}
      type="button"
    >
      {t("enroll.submit")} {count}
    </button>
  );
};

const LocaleSwitcher = (): ReactNode => {
  const { i18n } = useTranslation();

  return (
    <button
      onClick={() => {
        void i18n.changeLanguage("zh-Hans");
      }}
      type="button"
    >
      switch
    </button>
  );
};

test("ツールバーの言語を切り替えると、story の訳が変わり、子の state が残る", async () => {
  const story = <StoryCounter />;

  const { rerender } = render(
    <StoryFrame contentLang={undefined} locale="ja" theme="light">
      {story}
    </StoryFrame>,
  );

  await userEvent.click(
    screen.getByRole("button", { name: "パスキーを登録 0" }),
  );

  rerender(
    <StoryFrame contentLang={undefined} locale="en" theme="light">
      {story}
    </StoryFrame>,
  );

  expect(
    screen.getByRole("button", { name: "Register the passkey 1" }),
  ).toBeDefined();
  expect(document.documentElement.lang).toBe("en");
});

test("contentLang が未指定のときは、画面内の言語切り替えに html の lang が追従し、配色を変えても維持される", async () => {
  const story = <LocaleSwitcher />;

  const { rerender } = render(
    <StoryFrame contentLang={undefined} locale="ja" theme="light">
      {story}
    </StoryFrame>,
  );

  expect(document.documentElement.lang).toBe("ja");

  await act(async () => {
    await userEvent.click(screen.getByRole("button", { name: "switch" }));
  });

  expect(document.documentElement.lang).toBe("zh-Hans");
  expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBeNull();

  rerender(
    <StoryFrame contentLang={undefined} locale="ja" theme="dark">
      {story}
    </StoryFrame>,
  );

  expect(document.documentElement.lang).toBe("zh-Hans");
  expect(document.documentElement.dataset["theme"]).toBe("dark");

  rerender(
    <StoryFrame contentLang={undefined} locale="en" theme="dark">
      {story}
    </StoryFrame>,
  );

  expect(document.documentElement.lang).toBe("en");
});

test("contentLang を明示したときは、画面内で言語を切り替えても html の lang を固定する", async () => {
  render(
    <StoryFrame contentLang="ja" locale="ja" theme="light">
      <LocaleSwitcher />
    </StoryFrame>,
  );

  expect(document.documentElement.lang).toBe("ja");

  await act(async () => {
    await userEvent.click(screen.getByRole("button", { name: "switch" }));
  });

  expect(document.documentElement.lang).toBe("ja");
});
