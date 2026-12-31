import type { Meta, StoryObj } from "@storybook/react-vite";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterContextProvider, useRouterState } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";

import { VStack } from "@analemma/ui/layout";

import { DraftsSection } from "@/features/articles/list/drafts-section";
import type { FakeReply, FakeRoutes } from "@/testing/create-fake-api";
import { createTestApp } from "@/testing/create-test-app";
import {
  createArticleRoutes,
  type FakeArticleSeed,
} from "@/testing/fake-routes/create-article-routes";
import { failedReply, pendingReply } from "@/testing/fake-routes/fake-replies";
import { sampleImage } from "@/testing/sample-images";

const NOTES = { id: "019c0000-0000-7000-8000-0000000000a1", name: "記事" };
const DAILY = { id: "019c0000-0000-7000-8000-0000000000a2", name: "日常" };

const DRAFTS: readonly FakeArticleSeed[] = [
  {
    title: "左にソース、右に見た目。エディタを1つのテキストで作る",
    opening:
      "左のソースエディタと右の WYSIWYG エディタは、同じ1つのテキストを見ている。どちらで打っても、もう片方には次のフレームで届く。",
    datetime: "2026-12-03T10:24:00+09:00",
    cover: {
      id: "019c0000-0000-7000-8000-0000000000b1",
      deliveryImages: sampleImage("night-harbor"),
    },
    tags: [NOTES, DAILY],
  },
  {
    title: "12月の朝",
    opening:
      "今年もあと少し。12月に入ってから、毎朝コーヒーを淹れる前に5分だけ外に出ている。",
    datetime: "2026-12-03T09:12:00+09:00",
    tags: [DAILY],
  },
  {
    title: "カメラを2台持ち歩くのを、やめた理由",
    opening: "結局、1台に戻した。理由は3つある。",
    datetime: "2026-11-30T22:41:00+09:00",
    tags: [NOTES],
  },
];

type Args = {
  /** 一覧に置く下書きの数。 */
  count: 1 | 2 | 3;
  /** 非公開として保存したときと、削除したときの応答。 */
  reply: "saved" | "pending" | "failed";
};

const hrefOf = (id: string) => `#${id}`;

const ShelfWhenReady = (): ReactNode => {
  const ready = useRouterState({
    select: (router) => router.matches.length > 0,
  });

  return <VStack>{ready && <DraftsSection hrefOf={hrefOf} />}</VStack>;
};

type Unpublish = NonNullable<FakeRoutes["admin/articles/unpublish"]>;

const unpublishWith = (reply: Args["reply"], saved: Unpublish): Unpublish => {
  if (reply === "pending") {
    return () => pendingReply<FakeReply<"admin/articles/unpublish">>();
  }

  return reply === "failed" ? () => failedReply() : saved;
};

type Deletion = NonNullable<FakeRoutes["admin/articles/delete"]>;

const deletionWith = (reply: Args["reply"], done: Deletion): Deletion => {
  if (reply === "pending") {
    return () => pendingReply<FakeReply<"admin/articles/delete">>();
  }

  return reply === "failed" ? () => failedReply() : done;
};

const Example = ({ count, reply }: Args): ReactNode => {
  const [app] = useState(() => {
    const { routes } = createArticleRoutes({
      articles: DRAFTS.slice(0, count),
      pinned: [NOTES.id],
    });

    const preview = createTestApp({
      path: "/",
      routes: {
        ...routes,
        "admin/articles/unpublish": unpublishWith(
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
        <ShelfWhenReady />
      </RouterContextProvider>
    </QueryClientProvider>
  );
};

const meta = {
  title: "features/articles/DraftsSection",
  component: Example,
  parameters: { layout: "padded", stage: null },
  args: { count: 1, reply: "saved" },
  argTypes: { count: { control: false }, reply: { control: false } },
} satisfies Meta<typeof Example>;

export default meta;

type Story = StoryObj<typeof meta>;

export const One: Story = {};

export const Two: Story = { args: { count: 2 } };

export const Three: Story = { args: { count: 3 } };

export const Saving: Story = { args: { count: 3, reply: "pending" } };

export const SaveFailed: Story = { args: { count: 3, reply: "failed" } };
