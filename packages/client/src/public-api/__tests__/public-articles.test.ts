import { implement } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { expect, expectTypeOf, test } from "bun:test";

import { contract } from "@analemma/contract";

import { type PublishedArticle, createAnalemmaClient } from "../../index";

const IMAGE_ID = "019b0000-0000-7000-8000-000000000001";

const ARTICLE: PublishedArticle = {
  slug: "winter-walk",
  title: "冬の散歩",
  datetime: "2026-12-01T00:00:00.000Z",
  cover: { available: false },
  summary: "朝の光",
  listedIn: [{ kind: "article-list", slug: "notes" }],
  body: `本文\n\n::image{#${IMAGE_ID}}`,
  images: {
    [IMAGE_ID]: {
      id: IMAGE_ID,
      title: "雪道",
      description: null,
      alt: "雪道",
      takenAt: null,
      takenAtOffset: null,
      camera: null,
      lens: null,
      focalLength: null,
      fNumber: null,
      exposureTime: null,
      iso: null,
      deliveryImages: [
        {
          width: 640,
          height: 320,
          url: `http://localhost:5173/media/${IMAGE_ID}/640.avif`,
        },
      ],
    },
  },
  missingImage: {
    url: "http://localhost:5173/media/missing-image.svg",
    width: 1200,
    height: 800,
  },
  publishedAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-02T00:00:00.000Z",
};

const URL_BASE = "http://127.0.0.1:8788";

const serveFakeCms = (): ((request: Request) => Promise<Response>) => {
  const os = implement({ public: { articles: contract.public.articles } });

  const handler = new RPCHandler(
    os.router({
      public: {
        articles: {
          get: os.public.articles.get.handler(({ errors, input }) => {
            if (input.slug === "broken") {
              throw new Error("テスト用の CMS の想定外の失敗");
            }

            if (input.slug !== ARTICLE.slug) {
              throw errors.NOT_FOUND();
            }

            return ARTICLE;
          }),
        },
      },
    }),
  );

  return async (request) => {
    const { response } = await handler.handle(request, {
      prefix: "/api",
      context: {},
    });

    return response ?? new Response(null, { status: 404 });
  };
};

test("公開している記事を取得し、無いときは undefined を返すこと", async () => {
  const client = createAnalemmaClient({
    url: URL_BASE,
    fetch: serveFakeCms(),
  });

  const article = await client.articles.get(ARTICLE.slug);
  expect(article).toEqual(ARTICLE);
  expectTypeOf(article).toEqualTypeOf<PublishedArticle | undefined>();

  expect(await client.articles.get("missing")).toBeUndefined();
});

test("slug の形に合わない名前は公開 API を呼ばずに undefined を返し、想定外の失敗は投げること", async () => {
  const requests: string[] = [];
  const redirects: string[] = [];
  const fake = serveFakeCms();

  const client = createAnalemmaClient({
    url: URL_BASE,
    fetch: async (request) => {
      requests.push(request.url);
      redirects.push(request.redirect);

      return fake(request);
    },
  });

  for (const slug of ["Bad", "a b", "../a", "", "a".repeat(101)]) {
    expect(await client.articles.get(slug)).toBeUndefined();
  }

  expect(requests).toEqual([]);
  expect(await client.articles.get(ARTICLE.slug)).toEqual(ARTICLE);
  expect(redirects).toEqual(["error"]);
  expect(client.articles.get("broken")).rejects.toThrow();
});
