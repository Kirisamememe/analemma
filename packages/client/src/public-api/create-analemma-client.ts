import { createORPCClient, ORPCError, safe } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type {
  ContractRouterClient,
  InferContractRouterInputs,
  InferContractRouterOutputs,
} from "@orpc/contract";
import { z } from "zod";

import {
  type contract,
  articleSlug,
  pageModuleSlug,
  imageId,
} from "@analemma/contract";

import type { AnyKind, KindContent } from "../kinds/define-kind";

type PublicRouter = Pick<typeof contract, "public">;
type PublicOutputs = InferContractRouterOutputs<PublicRouter>["public"];
type PageModuleOutputs = PublicOutputs["pageModules"];

/** 公開している記事。 */
export type PublishedArticle = PublicOutputs["articles"]["get"];

/** 公開している画像。 */
export type PublishedImage = PublicOutputs["images"]["get"];

/** 公開しているページモジュールの一覧の1件。 */
export type PageModuleSummary =
  PageModuleOutputs["list"]["pageModules"][number];

/** 一覧を絞る条件。 */
export type PageModuleFilter =
  InferContractRouterInputs<PublicRouter>["public"]["pageModules"]["list"];

/** 種類の定義から推論した型の中身を持つ、公開しているページモジュール。 */
export type PageModule<K extends AnyKind> = Omit<
  PageModuleOutputs["get"],
  "content"
> & {
  /** 種類の定義で検査した中身。 */
  readonly content: KindContent<K>;
};

/** CMS の内部用のポートの URL と、リクエストに使う fetch。 */
export type AnalemmaClientOptions = {
  /** CMS の内部用のポートの URL(`http://127.0.0.1:8788` など)。 */
  readonly url: string;
  /** リクエストに使う fetch。 */
  readonly fetch?: (request: Request) => Promise<Response>;
};

/** 公開 API を呼ぶ client。 */
export type AnalemmaClient = {
  /** 公開している記事を読む関数。 */
  readonly articles: {
    /** slug で記事を引く。 */
    readonly get: (slug: string) => Promise<PublishedArticle | undefined>;
  };
  /** 公開している画像を読む関数。 */
  readonly images: {
    /** ID で画像を引く。 */
    readonly get: (id: string) => Promise<PublishedImage | undefined>;
  };
  /** 公開しているページモジュールを読む関数。 */
  readonly pageModules: {
    /** 種類と slug でページモジュールを引く。 */
    readonly get: <K extends AnyKind>(
      kind: K,
      slug: string,
    ) => Promise<PageModule<K> | undefined>;
    /** 公開しているページモジュールを、作った順に並べる。 */
    readonly list: (filter?: PageModuleFilter) => Promise<PageModuleSummary[]>;
  };
};

const getOrUndefined = async <T>(
  request: Promise<T>,
): Promise<T | undefined> => {
  const { data, error } = await safe(request);

  if (error === null) return data;

  if (
    error instanceof ORPCError &&
    error.defined &&
    error.code === "NOT_FOUND"
  ) {
    return undefined;
  }

  throw error;
};

/** 公開サイトのサーバーから、CMS の公開 API を呼ぶ client を作る。 */
export const createAnalemmaClient = ({
  fetch = async (request) => globalThis.fetch(request),
  url,
}: AnalemmaClientOptions): AnalemmaClient => {
  const client: ContractRouterClient<PublicRouter> = createORPCClient(
    new RPCLink({
      url: new URL("/api", url).href,
      fetch: async (request) =>
        fetch(new Request(request, { redirect: "error" })),
    }),
  );

  return {
    articles: {
      get: async (slug) =>
        articleSlug.safeParse(slug).success
          ? getOrUndefined(client.public.articles.get({ slug }))
          : undefined,
    },
    images: {
      get: async (id) =>
        imageId.safeParse(id).success
          ? getOrUndefined(client.public.images.get({ id }))
          : undefined,
    },
    pageModules: {
      get: async <K extends AnyKind>(
        kind: K,
        slug: string,
      ): Promise<PageModule<K> | undefined> => {
        if (!pageModuleSlug.safeParse(slug).success) {
          return undefined;
        }

        const data = await getOrUndefined(
          client.public.pageModules.get({ kind: kind.name, slug }),
        );

        if (data === undefined) return undefined;

        return {
          ...data,
          content: z.parse<K["content"]>(kind.content, data.content),
        };
      },
      list: async (filter = {}) =>
        (await client.public.pageModules.list(filter)).pageModules,
    },
  };
};
