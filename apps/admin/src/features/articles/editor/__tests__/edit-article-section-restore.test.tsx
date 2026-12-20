import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";

import { EditArticleSection } from "../edit-article-section";

import type { ArticleDetail } from "@/features/articles/queries/article-query";
import { ARTICLE_BACKUPS } from "@/features/articles/saving/article-backup";
import { createTestApp } from "@/testing/create-test-app";
import {
  CLOSED_PREVIEW,
  createFakeBodyEditors,
} from "@/testing/fake-body-editors";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const UPDATED_AT = "2026-12-05T01:00:00.000Z";

const BACKED_UP_BODY = "# 冬の朝\n\n公開した後の書きかけ";

/** 開いた記事を元にした、ブラウザの書きかけ。 */
const backupOf = (
  { id, slug, title, datetime, coverImageId }: ArticleDetail,
  updatedAt: string,
) => ({
  id,
  updatedAt,
  slug,
  title,
  datetime,
  coverImageId,
  summary: "書きかけの概要",
  body: BACKED_UP_BODY,
});

/** 公開中の記事と、その記事を元にした書きかけを置いて、編集の画面を描く。 */
const setUp = async (backedUpOn: string) => {
  const { routes } = createArticleRoutes({
    articles: [
      {
        title: "冬の朝",
        datetime: "2026-12-01T00:00:00Z",
        body: "# 冬の朝\n\n公開した本文",
        status: "published",
        updatedAt: UPDATED_AT,
      },
    ],
  });

  const app = createTestApp({ path: "/", routes });
  const { api, localDatabase } = app.router.options.context;
  const { articles } = await api.admin.articles.list();
  const id = articles[0]?.id ?? "";
  const backups = localDatabase.table(ARTICLE_BACKUPS);

  await backups.save(id, {
    value: backupOf(await api.admin.articles.get({ id }), backedUpOn),
    seen: null,
  });

  await app.router.load();

  const editors = createFakeBodyEditors();

  render(
    <EditArticleSection
      back={null}
      id={id}
      openEditor={editors.open}
      preview={CLOSED_PREVIEW}
    />,
    {
      wrapper: withAppProviders(app),
    },
  );

  await waitFor(() => {
    expect(editors.opened).toHaveLength(1);
  });

  return { editors, load: () => backups.load(id) };
};

describe("EditArticleSection の、ブラウザの書きかけからの再開", () => {
  test("開いた記事と同じ版を元にした書きかけがあれば、書きかけから再開し、書きかけをブラウザに残した日時を出す", async () => {
    const user = userEvent.setup();
    const { editors } = await setUp(UPDATED_AT);

    expect(editors.opened[0]?.value()).toBe(BACKED_UP_BODY);
    expect(screen.getByText(/にこのブラウザに保存$/v)).toBeDefined();

    await user.click(screen.getByRole("button", { name: "記事情報" }));

    expect(screen.getByRole("textbox", { name: /^概要/v })).toHaveProperty(
      "value",
      "書きかけの概要",
    );
  });

  test("書きかけの後に server の記事が変わっていたら、書きかけを使わずに最新の記事を開き、次の保存で書きかけを上書きする", async () => {
    const { editors, load } = await setUp("2026-12-04T01:00:00.000Z");

    expect(editors.opened[0]?.value()).toBe("# 冬の朝\n\n公開した本文");
    expect(screen.queryByText(/このブラウザに保存$/v)).toBeNull();

    act(() => {
      editors.opened[0]?.write("# 冬の朝\n\n最新に書き足した");
    });

    cleanup(); // 画面を離れると、待っている保存を済ませる

    await waitFor(async () => {
      expect(await load()).toMatchObject({
        _tag: "Found",
        value: {
          updatedAt: UPDATED_AT,
          summary: null,
          body: "# 冬の朝\n\n最新に書き足した",
        },
      });
    });
  });
});
