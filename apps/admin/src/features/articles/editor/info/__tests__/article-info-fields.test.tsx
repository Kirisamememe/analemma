import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "bun:test";
import type { ReactNode } from "react";

import { useInfoForm } from "../../hooks/use-info-form";
import { ArticleInfoFields } from "../article-info-fields";

import type { ArticleContent } from "@/features/articles/logic/article-content";
import { createTestApp } from "@/testing/create-test-app";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const ARTICLE: ArticleContent = {
  slug: "winter-morning",
  title: "冬の朝",
  datetime: "2026-12-08T00:00:00.000Z",
  coverImageId: null,
  summary: null,
  body: "",
};

/** 記事情報の欄を、外せる形で描く。 */
const setUp = async () => {
  const app = createTestApp({ path: "/", routes: {} });
  const read = { datetime: (): string | null => null };

  await app.router.load();

  const Info = ({ isMounted }: Record<"isMounted", boolean>): ReactNode => {
    const { form, fields, problems, uncommittedInputs, dropPartialDatetime } =
      useInfoForm(ARTICLE);

    read.datetime = () => fields.read().datetime;

    return (
      isMounted && (
        <ArticleInfoFields
          detachRef={dropPartialDatetime}
          form={form}
          problems={problems}
          uncommittedInputs={uncommittedInputs}
          onChange={() => undefined}
          onTitleChange={() => undefined}
        />
      )
    );
  };

  const { rerender } = render(<Info isMounted />, {
    wrapper: withAppProviders(app),
  });

  return {
    datetime: () => read.datetime(),
    redraw: () => {
      rerender(<Info isMounted />);
    },
    detach: () => {
      rerender(<Info isMounted={false} />);
    },
  };
};

test("日時を消している途中で欄が外れたら、途中の値を残さずに日時を空にする", async () => {
  const { datetime, redraw, detach } = await setUp();
  const [year] = screen.getAllByRole("spinbutton");

  if (year === undefined) throw new Error("日時の欄が無い");

  await userEvent.click(year);
  await userEvent.keyboard("{Backspace>4/}");

  redraw();
  expect(datetime()).not.toBeNull();

  detach();
  expect(datetime()).toBeNull();
});

test("日時が入力の途中でなければ、欄が外れても日時を変えない", async () => {
  const { datetime, detach } = await setUp();

  detach();

  expect(datetime()).toBe(ARTICLE.datetime);
});
