import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { useArticleBackup } from "../use-article-backup";
import { useArticleReopening } from "../use-article-reopening";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import {
  articleQueryKey,
  loadArticle,
} from "@/features/articles/queries/article-query";
import { ARTICLE_BACKUPS } from "@/features/articles/saving/article-backup";
import { createTestApp } from "@/testing/create-test-app";
import { createArticleRoutes } from "@/testing/fake-routes/create-article-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

/** 描くたびに見えていた、開き直した回数と、記事と書きかけの本文。 */
type Snapshot = {
  /** 開き直した回数。 */
  readonly count: number;
  /** server の記事の本文(読み終える前は undefined)。 */
  readonly body: string | undefined;
  /** ブラウザの書きかけの本文(無ければ null、読み終える前は undefined)。 */
  readonly backupBody: string | null | undefined;
};

/** 編集の画面と同じく、記事とブラウザの書きかけを読みながら、開き直す操作を持つ。 */
const useHarness = (id: string) => {
  const { api } = useAppContext();

  const article = useApiQuery({
    key: articleQueryKey(id),
    load: () => loadArticle(api, id),
  });

  const backup = useArticleBackup(id);
  const reopening = useArticleReopening(id);

  const body =
    article._tag === "Loaded" && article.data._tag === "Succeeded"
      ? article.data.data.body
      : undefined;

  const backupBody = (): string | null | undefined => {
    if (backup === undefined) return undefined;

    return backup._tag === "Found" ? backup.value.body : null;
  };

  return { reopening, body, backupBody: backupBody() };
};

const setUp = async () => {
  const { routes } = createArticleRoutes({
    articles: [
      {
        title: "冬の朝",
        datetime: "2026-12-01T00:00:00Z",
        body: "# 冬の朝\n\n開いた本文",
      },
    ],
  });

  const app = createTestApp({ path: "/", routes });
  const { api, localDatabase } = app.router.options.context;
  const { drafts } = await api.admin.articles.drafts();
  const article = await api.admin.articles.get({ id: drafts[0]?.id ?? "" });

  await app.router.load();

  const snapshots: Snapshot[] = [];

  const { result } = renderHook(
    () => {
      const harness = useHarness(article.id);

      snapshots.push({
        count: harness.reopening.count,
        body: harness.body,
        backupBody: harness.backupBody,
      });

      return harness;
    },
    { wrapper: withAppProviders(app) },
  );

  return { api, localDatabase, article, result, snapshots };
};

describe("useArticleReopening", () => {
  test("記事とブラウザの書きかけを読み直し終えてから、開き直した回数を進める", async () => {
    const { api, localDatabase, article, result, snapshots } = await setUp();

    await waitFor(() => {
      expect(result.current).toMatchObject({
        body: "# 冬の朝\n\n開いた本文",
        backupBody: null,
      });
    });

    const { id, slug, title, datetime, coverImageId, summary } = article;

    await api.admin.articles.saveDraft({
      id,
      slug,
      title,
      datetime,
      coverImageId,
      summary,
      body: "# 冬の朝\n\nほかのタブで書いた",
      baseUpdatedAt: article.updatedAt,
    });
    await localDatabase.table(ARTICLE_BACKUPS).save(id, {
      value: { ...article, body: "ほかのタブで残した" },
      seen: null,
    });

    act(() => {
      result.current.reopening.reopen();
    });

    await waitFor(() => {
      expect(result.current.reopening.count).toBe(1);
    });
    expect(snapshots.find(({ count }) => count === 1)).toEqual({
      count: 1,
      body: "# 冬の朝\n\nほかのタブで書いた",
      backupBody: "ほかのタブで残した",
    });
  });
});
