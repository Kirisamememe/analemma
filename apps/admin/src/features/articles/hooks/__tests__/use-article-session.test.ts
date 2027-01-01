import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";

import { useArticleSession } from "../use-article-session";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import type { ArticleContent } from "@/features/articles/logic/article-content";
import {
  type ArticleDetail,
  articleQueryKey,
  loadArticle,
} from "@/features/articles/queries/article-query";
import { articleBackup } from "@/features/articles/saving/article-backup";
import { openLocalDatabase } from "@/local-store/local-database";
import {
  ALL_ARTICLES_KEY,
  LISTED_ARTICLES_KEY,
} from "@/queries/article-list-keys";
import { loadAllArticles } from "@/queries/articles-query";
import { createTestApp } from "@/testing/create-test-app";
import {
  type FakeArticleSeed,
  createArticleRoutes,
} from "@/testing/fake-routes/create-article-routes";
import { withAppProviders } from "@/testing/hook-wrappers";

afterEach(cleanup);

const EDITED: ArticleContent = {
  slug: "winter-morning",
  title: "冬の朝",
  datetime: "2026-12-08T00:00:00.000Z",
  coverImageId: null,
  summary: null,
  body: "# 冬の朝\n\n書き直した",
};

const NOT_RESTORED = { restoredAt: null, backupSavedAt: null };

const useHarness = (article: ArticleDetail, onStale: () => void) => {
  const { api } = useAppContext();

  const loaded = useApiQuery({
    key: articleQueryKey(article.id),
    load: () => loadArticle(api, article.id),
  });

  const drafts = useApiQuery({
    key: ALL_ARTICLES_KEY,
    load: () => loadAllArticles(api),
  }); // 一覧へ戻った後の、下書きの一覧

  return {
    loaded,
    drafts,
    session: useArticleSession(article, { ...NOT_RESTORED, onStale }),
  };
};

const setUp = async (seed: FakeArticleSeed) => {
  const { routes } = createArticleRoutes({ articles: [seed] });

  const localDatabase = openLocalDatabase({
    indexedDB: new IDBFactory(),
    IDBKeyRange,
  });

  const app = createTestApp({ path: "/", routes, localDatabase });
  const { api } = app.router.options.context;

  const { drafts, articles } = await api.admin.articles.list({});

  const id = drafts[0]?.id ?? articles[0]?.id ?? "";
  const article = await api.admin.articles.get({ id });

  await app.router.load();

  const stale = { count: 0 };

  const { result } = renderHook(
    () =>
      useHarness(article, () => {
        stale.count += 1;
      }),
    {
      wrapper: withAppProviders(app),
    },
  );

  const save = async (): Promise<void> => {
    await act(async () => {
      result.current.session.connect({
        read: () => EDITED,
      });
      result.current.session.touch();
      await result.current.session.flush();
    });
  };

  const backups = localDatabase.table({
    name: "articleBackups",
    schema: articleBackup,
  });

  return { app, api, article, result, save, backups, stale };
};

const savedDrafts = (calls: readonly string[]) =>
  calls.filter((path) => path === "admin/articles/saveDraft");

describe("useArticleSession", () => {
  test("下書きは、server の下書きを書き換え、ブラウザには残さない", async () => {
    const { app, api, article, save, backups } = await setUp({
      title: "下書き",
      datetime: "2026-12-01T00:00:00Z",
    });

    await save();

    expect(savedDrafts(app.calls)).toHaveLength(1);
    expect(await api.admin.articles.get({ id: article.id })).toMatchObject(
      EDITED,
    );
    expect(await backups.load(article.id)).toEqual({ _tag: "Missing" });
  });

  test("下書きを保存できたら、下書きの一覧を取り直して、保存した書きかけを出す", async () => {
    const { result, save } = await setUp({
      title: "下書き",
      datetime: "2026-12-01T00:00:00Z",
    });

    await waitFor(() => {
      expect(result.current.drafts._tag).toBe("Loaded");
    });
    await save();

    await waitFor(() => {
      const { drafts } = result.current;

      expect(
        drafts._tag === "Loaded" &&
          drafts.data.drafts.map((draft) => draft.title),
      ).toEqual([EDITED.title]);
    });
  });

  test("下書きを編集しても保存しても、下書きを含まない一覧のキャッシュは破棄も再取得もしない", async () => {
    const { app, result, save } = await setUp({
      title: "下書き",
      datetime: "2026-12-01T00:00:00Z",
    });

    await waitFor(() => {
      expect(result.current.drafts._tag).toBe("Loaded");
    });

    const listed = { articles: [], drafts: [] };

    app.queryClient.setQueryData(LISTED_ARTICLES_KEY, listed);
    await save();
    await waitFor(() => {
      expect(app.queryClient.isFetching()).toBe(0);
    });

    expect(app.queryClient.getQueryState(LISTED_ARTICLES_KEY)).toMatchObject({
      isInvalidated: false,
      dataUpdateCount: 1,
    });
    expect(app.queryClient.getQueryData(LISTED_ARTICLES_KEY)).toBe(listed);
  });

  test("保存を待つ間に編集を閉じたら、保存が終わるまで下書きの一覧を読まず、残す一覧も新しくする", async () => {
    const { app, api, article, result } = await setUp({
      title: "下書き",
      datetime: "2026-12-01T00:00:00Z",
    });

    const { session } = result.current;

    await waitFor(() => {
      expect(result.current.drafts._tag).toBe("Loaded");
    });

    const disconnect = session.connect({
      read: () => EDITED,
    });

    cleanup();
    session.touch();
    disconnect();

    const { drafts } = await loadAllArticles(api);

    expect(savedDrafts(app.calls)).toHaveLength(1);
    expect(drafts).toMatchObject([{ id: article.id, title: EDITED.title }]);
    await waitFor(() => {
      expect(app.queryClient.getQueryData(ALL_ARTICLES_KEY)).toEqual({
        articles: [],
        drafts,
      });
    });
  });

  test("保存を待つ間も入力を続けたら、未保存の変更が入っていない下書きの一覧をキャッシュに残さない", async () => {
    const { app, result } = await setUp({
      title: "下書き",
      datetime: "2026-12-01T00:00:00Z",
    });

    const { session } = result.current;

    await waitFor(() => {
      expect(result.current.drafts._tag).toBe("Loaded");
    });

    const disconnect = session.connect({
      read: () => {
        queueMicrotask(session.touch); // 読んだ内容を送っている間に、続きを打つ

        return EDITED;
      },
    });

    cleanup();
    session.touch();
    await session.flush();
    await Bun.sleep(20);

    expect(savedDrafts(app.calls)).toHaveLength(1);
    expect(app.queryClient.getQueryData(ALL_ARTICLES_KEY)).toBeUndefined();
    disconnect();
  });

  test("公開中の記事は、server に送らず、開いたときの updatedAt と一緒にブラウザに残す", async () => {
    const { app, article, save, backups } = await setUp({
      title: "公開中",
      datetime: "2026-12-01T00:00:00Z",
      status: "published",
    });

    await save();

    expect(savedDrafts(app.calls)).toEqual([]);
    expect(await backups.load(article.id)).toMatchObject({
      _tag: "Found",
      value: { ...EDITED, id: article.id, updatedAt: article.updatedAt },
    });
  });

  test("開いた後に公開されていたら、書きかけをブラウザに残し、記事を取り直す", async () => {
    const { app, api, article, result, save, backups } = await setUp({
      title: "下書き",
      datetime: "2026-12-01T00:00:00Z",
    });

    await waitFor(() => {
      expect(result.current.loaded._tag).toBe("Loaded");
    });
    await api.admin.articles.publish({ id: article.id });
    await save();

    expect(await backups.load(article.id)).toMatchObject({ _tag: "Found" });
    await waitFor(() => {
      expect(result.current.loaded).toMatchObject({
        _tag: "Loaded",
        data: { _tag: "Succeeded", data: { status: "published" } },
      });
    });
    expect(
      app.calls.filter((path) => path === "admin/articles/get").length,
    ).toBeGreaterThanOrEqual(3);
  });

  test("ほかのタブが先に下書きを保存していたら、server に断られて書き換えず、開き直しを頼む", async () => {
    const { api, article, save, stale } = await setUp({
      title: "下書き",
      datetime: "2026-12-01T00:00:00Z",
    });

    const other = await api.admin.articles.saveDraft({
      id: article.id,
      ...EDITED,
      body: "ほかのタブで書いた",
      baseUpdatedAt: article.updatedAt,
    });

    await save();

    expect(stale.count).toBe(1);
    expect(await api.admin.articles.get({ id: article.id })).toEqual(other);
  });

  test("公開中の記事で、ほかのタブが先にブラウザに書きかけを残していたら、書かずに開き直しを頼む", async () => {
    const { article, save, backups, stale } = await setUp({
      title: "公開中",
      datetime: "2026-12-01T00:00:00Z",
      status: "published",
    });

    const other = {
      ...EDITED,
      body: "ほかのタブで書いた",
      id: article.id,
      updatedAt: article.updatedAt,
    };

    await backups.save(article.id, { value: other, seen: null });
    await save();

    expect(stale.count).toBe(1);
    expect(await backups.load(article.id)).toMatchObject({ value: other });
  });
});
