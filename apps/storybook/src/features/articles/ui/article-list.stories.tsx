import type { Meta, StoryObj } from "@storybook/react-vite";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterContextProvider, useRouterState } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";

import { VStack } from "@analemma/ui/layout";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import { FilterPopover } from "@/components/list-filters/filter-popover";
import { ListConditions } from "@/components/list-filters/ui/list-conditions";
import { ListOrder } from "@/components/list-filters/ui/list-order";
import { DeleteArticleDialog } from "@/features/articles/delete-article-dialog";
import type { ArticleDeletion } from "@/features/articles/hooks/use-delete-article";
import {
  type ArticleSummary,
  loadArticles,
} from "@/features/articles/queries/articles-query";
import {
  ArticleList,
  type ArticleOrder,
} from "@/features/articles/ui/article-list";
import { ARTICLES_QUERY_KEY } from "@/queries/article-list-keys";
import type { FakeReply, FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import {
  createArticleRoutes,
  type FakeArticleSeed,
} from "@/testing/fake-routes/create-article-routes";
import { failedReply, pendingReply } from "@/testing/fake-routes/fake-replies";
import { type SampleImageName, sampleImage } from "@/testing/sample-images";

// ---------------------------------------------
// サンプルの記事
// ---------------------------------------------

const tag = (index: number, name: string) => ({
  id: `019c0000-0000-7000-8000-0000000000${String(index).padStart(2, "0")}`,
  name,
});

const ESSAY = tag(10, "記事");
const NOTES = tag(11, "手記");
const TRAVEL = tag(12, "旅の記録");
const DAILY = tag(20, "日常");
const PHOTO = tag(21, "写真");
const FILM = tag(22, "フィルム");
const TRIP = tag(23, "旅");
const MOVING = tag(24, "引っ越し");
const BOOKS = tag(25, "本");
const DEV = tag(26, "開発");
const TYPESCRIPT = tag(27, "TypeScript");
const KYOTO = tag(28, "京都");

const PINNED_IDS = [ESSAY.id, NOTES.id, TRAVEL.id];
const PINNED: ReadonlySet<string> = new Set(PINNED_IDS);

const cover = (index: number, name: SampleImageName) => ({
  id: `019c0000-0000-7000-8000-0000000001${String(index).padStart(2, "0")}`,
  deliveryImages: sampleImage(name),
});

const ARTICLES: readonly FakeArticleSeed[] = [
  {
    title: "冬至の夜に、柚子湯",
    summary: "一年でいちばん長い夜に。",
    datetime: "2026-12-21T21:00:00+09:00",
    publishedAt: "2026-12-21T22:10:00+09:00",
    status: "published",
    tags: [NOTES, DAILY],
  },
  {
    title: "初雪の朝",
    summary: "起きたら、向かいの屋根が白かった。",
    datetime: "2026-11-28T07:30:00+09:00",
    publishedAt: "2026-11-28T08:02:00+09:00",
    status: "published",
    cover: cover(1, "snow-path"),
    tags: [NOTES, DAILY],
  },
  {
    title: "秋の奈良で、フィルムを3本使い切った",
    summary:
      "鹿と紅葉と、朝の参道。ISO 400 のネガで撮った108枚から、気に入ったものを並べる。",
    datetime: "2026-11-21T18:00:00+09:00",
    publishedAt: "2026-11-23T09:00:00+09:00",
    status: "published",
    cover: cover(2, "green-hills"),
    tags: [ESSAY, TRAVEL, PHOTO, FILM, TRIP],
  },
  {
    title: "引っ越しの片づけが、まだ終わらない",
    summary: "段ボールが、あと7箱ある。",
    datetime: "2026-11-09T20:00:00+09:00",
    status: "unpublished",
    tags: [NOTES, DAILY, MOVING],
  },
  {
    title: "雨の日の散歩",
    summary:
      "傘をさして、駅の反対側まで歩いた。濡れた路面がいちばん明るかった。",
    datetime: "2026-10-14T16:00:00+09:00",
    publishedAt: "2026-10-15T12:00:00+09:00",
    status: "published",
    cover: cover(3, "sea-mist"),
    tags: [NOTES, PHOTO],
  },
  {
    title: "夏の終わりに読んだ5冊",
    summary: "旅の本が2冊、写真集が1冊、小説が2冊。",
    datetime: "2026-09-02T22:00:00+09:00",
    publishedAt: "2026-09-03T08:00:00+09:00",
    status: "unpublished",
    tags: [ESSAY, BOOKS],
  },
  {
    title: "TypeScript の型で、画面の状態を取り違えないようにする",
    summary:
      "読み込み中・失敗・空・読み込み済みを判別共用体で表し、描き分けの漏れを型検査で止める。",
    datetime: "2026-07-20T10:00:00+09:00",
    publishedAt: "2026-07-20T10:30:00+09:00",
    status: "published",
    tags: [ESSAY, DEV, TYPESCRIPT],
  },
  {
    title: "サイトを作り直しています",
    summary: "しばらく、表示が崩れるかもしれません。",
    datetime: "2026-05-03T12:00:00+09:00",
    status: "published",
    tags: [DAILY],
  },
  {
    title: "2025年に撮った写真から12枚",
    summary: "1月の雪山から、12月の路地まで。1か月に1枚ずつ選んだ。",
    datetime: "2025-12-31T23:00:00+09:00",
    publishedAt: "2026-01-02T10:00:00+09:00",
    status: "published",
    cover: cover(4, "dusk-ridge"),
    tags: [ESSAY, PHOTO],
  },
  {
    title: "京都の路地を、朝の6時に歩く",
    summary: "観光客が来る前の、まだ誰もいない石畳。",
    datetime: "2025-10-11T06:00:00+09:00",
    publishedAt: "2025-10-12T09:00:00+09:00",
    status: "published",
    cover: cover(5, "morning-lake"),
    tags: [NOTES, TRAVEL, KYOTO, PHOTO, TRIP],
  },
  {
    title: "春の手前",
    datetime: "2025-03-01T12:00:00+09:00",
    status: "published",
    tags: [NOTES],
  },
];

const STORED = {
  all: ARTICLES,
  published: ARTICLES.filter(({ status }) => status === "published"),
  none: [],
} as const;

type Status = ArticleSummary["status"];

type Args = {
  /** 最初の並び順。 */
  order: ArticleOrder;
  /** 作り物の server に置く記事。 */
  stored: keyof typeof STORED;
  /** 最初に絞り込む公開状態。 */
  selected: readonly Status[];
  /** 公開・非公開の切り替えと、削除の応答。 */
  reply: "done" | "pending" | "failed";
};

// ---------------------------------------------
// 一覧のプレビュー
// ---------------------------------------------

const ORDERS = [
  { value: "written", label: "執筆順" },
  { value: "published", label: "公開順" },
] as const;

const newestFirst = (left: string | null, right: string | null): number => {
  if (left === right) return 0;

  if (left === null) return 1;

  if (right === null) return -1;

  return left < right ? 1 : -1;
};

const sorted = (
  articles: readonly ArticleSummary[],
  order: ArticleOrder,
): readonly ArticleSummary[] =>
  order === "written"
    ? articles
    : articles.toSorted((left, right) =>
        newestFirst(left.publishedAt, right.publishedAt),
      );

const hrefOf = (id: string) => `#${id}`;

type Initial = Pick<Args, "order" | "selected">;

type LibraryProps = Initial & {
  /** 読み込んだ記事。 */
  loaded: readonly ArticleSummary[];
};

const Library = ({
  loaded,
  order: initialOrder,
  selected: initialSelected,
}: LibraryProps): ReactNode => {
  const [order, setOrder] = useState(initialOrder);
  const [selected, setSelected] = useState<string[]>([...initialSelected]);

  const [deletion, setDeletion] = useState<ArticleDeletion>();
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const countOf = (status: Status) =>
    loaded.filter((article) => article.status === status).length;

  const articles = sorted(loaded, order).filter(
    ({ status }) => selected.length === 0 || selected.includes(status),
  );

  const statuses = [
    { status: "published", label: "公開中", count: countOf("published") },
    { status: "unpublished", label: "非公開", count: countOf("unpublished") },
  ];

  return (
    <VStack gap={4}>
      <ListConditions
        filters={
          <FilterPopover
            statuses={statuses}
            selection={{ selected, onSelect: setSelected }}
            countLabel={(count) => `${count}件`}
            filtered={selected.length > 0}
            onClear={() => {
              setSelected([]);
            }}
          />
        }
        order={
          <ListOrder
            label="並べ替え"
            options={ORDERS}
            value={order}
            onChange={(value) => {
              setOrder(value === "published" ? "published" : "written");
            }}
          />
        }
      />
      <ArticleList
        articles={articles}
        order={order}
        hrefOf={hrefOf}
        pinnedTagIds={PINNED}
        filtered={selected.length > 0}
        onDelete={({ id, title, status }, onBeforeRemove) => {
          setDeletion({ id, title, status, onBeforeRemove });
          setIsDeleteOpen(true);
        }}
        onShowAll={() => {
          setSelected([]);
        }}
      />
      {deletion !== undefined && (
        <DeleteArticleDialog
          deletion={deletion}
          isOpen={isDeleteOpen}
          onClose={() => {
            setIsDeleteOpen(false);
          }}
        />
      )}
    </VStack>
  );
};

const LoadedLibrary = ({ order, selected }: Initial): ReactNode => {
  const { api } = useAppContext();

  const articles = useApiQuery({
    key: ARTICLES_QUERY_KEY,
    load: () => loadArticles(api),
  });

  return (
    articles._tag === "Loaded" && (
      <Library
        loaded={articles.data.articles}
        order={order}
        selected={selected}
      />
    )
  );
};

const LibraryWhenReady = ({ order, selected }: Initial): ReactNode => {
  const ready = useRouterState({
    select: (router) => router.matches.length > 0,
  });

  return (
    <VStack>
      {ready && <LoadedLibrary order={order} selected={selected} />}
    </VStack>
  );
};

type Publication = NonNullable<FakeRoutes["admin/articles/publish"]>;

const publicationWith = (
  reply: Args["reply"],
  done: Publication,
): Publication => {
  if (reply === "pending") {
    return () => pendingReply<FakeReply<"admin/articles/publish">>();
  }

  return reply === "failed" ? () => failedReply() : done;
};

type Deletion = NonNullable<FakeRoutes["admin/articles/delete"]>;

const deletionWith = (reply: Args["reply"], done: Deletion): Deletion => {
  if (reply === "pending") {
    return () => pendingReply<FakeReply<"admin/articles/delete">>();
  }

  return reply === "failed" ? () => failedReply() : done;
};

const Example = ({ order, stored, selected, reply }: Args): ReactNode => {
  const [app] = useState(() => {
    const { routes } = createArticleRoutes({
      articles: STORED[stored],
      pinned: PINNED_IDS,
    });

    const preview = createTestApp({
      path: "/",
      routes: {
        ...routes,
        "admin/articles/publish": publicationWith(
          reply,
          routes["admin/articles/publish"],
        ),
        "admin/articles/unpublish": publicationWith(
          reply,
          routes["admin/articles/unpublish"],
        ),
        "admin/articles/delete": deletionWith(
          reply,
          routes["admin/articles/delete"],
        ),
      },
    });

    void preview.router.load();

    return preview;
  });

  return (
    <QueryClientProvider client={app.queryClient}>
      <RouterContextProvider router={app.router}>
        <LibraryWhenReady order={order} selected={selected} />
      </RouterContextProvider>
    </QueryClientProvider>
  );
};

// ---------------------------------------------
// story
// ---------------------------------------------

const meta = {
  title: "features/articles/ArticleList",
  component: Example,
  parameters: { layout: "padded", stage: null },
  args: { order: "written", stored: "all", selected: [], reply: "done" },
  argTypes: {
    order: { control: false },
    stored: { control: false },
    selected: { control: false },
    reply: { control: false },
  },
} satisfies Meta<typeof Example>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Written: Story = {};

export const Published: Story = { args: { order: "published" } };

export const Empty: Story = { args: { stored: "none" } };

export const NoMatches: Story = {
  args: { stored: "published", selected: ["unpublished"] },
};

export const Switching: Story = { args: { reply: "pending" } };

export const SwitchFailed: Story = { args: { reply: "failed" } };
