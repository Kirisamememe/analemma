import {
  type ContentIssue,
  type PageModuleContent,
  type KindDefinition,
  type KindDefinitionInput,
  kindDefinition,
  toContentSchema,
} from "@analemma/contract";

import type {
  FakeInput,
  FakeOutput,
  FakeReply,
  FakeRoutes,
} from "@/testing/create-fake-api";

/** 作り物の server に最初に置く、1つのページモジュール。 */
export type FakePageModuleSeed = {
  /** 種類の名前。 */
  readonly kind: string;
  /** slug。 */
  readonly slug: string;
  /** タイトル。 */
  readonly title: string;
  /** 公開しているか。 */
  readonly published?: boolean;
  /** 最終更新日時(ISO 8601)。 */
  readonly updatedAt?: string;
  /** 中身。 */
  readonly content?: PageModuleContent;
};

/** 作り物の server に置くページモジュールと種類。 */
export type FakePageModuleState = {
  /** 種類の定義。 */
  readonly kinds?: readonly KindDefinitionInput[];
  /** 作った順に並べたページモジュール。 */
  readonly pageModules?: readonly FakePageModuleSeed[];
};

/** 作り物の server が持つ、1つのページモジュール。 */
export type FakePageModule = FakeOutput<"admin/pageModules/get">;

type PageModulePath =
  | "admin/pageModules/create"
  | "admin/pageModules/delete"
  | "admin/pageModules/get"
  | "admin/pageModules/list"
  | "admin/pageModules/publish"
  | "admin/pageModules/publishedValues"
  | "admin/pageModules/unpublish"
  | "admin/pageModules/update"
  | "admin/kinds/get"
  | "admin/kinds/list"
  | "admin/session/get";

type PageModuleReplies = { [Path in PageModulePath]: FakeReply<Path> };

type ReplyOverrides = {
  [Path in PageModulePath]?:
    | (() => PageModuleReplies[Path] | Promise<PageModuleReplies[Path]>)
    | undefined;
};

const FIRST_MOMENT = Date.parse("2026-03-01T09:00:00.000Z");
const MINUTE = 60_000;
const SESSION_EXPIRES_AT = "2026-03-02T09:00:00.000Z";
const MAX_ISSUES = 20;

const summaryOf = ({
  content: _content,
  ...summary
}: FakePageModule): FakeOutput<"admin/pageModules/list">["pageModules"][number] =>
  summary;

const withSortedKeys = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map((item: unknown) => withSortedKeys(item));
  }

  if (typeof value !== "object" || value === null) {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value)
      .toSorted(([a], [b]) => (a < b ? -1 : Number(a > b)))
      .map(([key, item]) => [key, withSortedKeys(item)]),
  );
};

const sameContent = (a: PageModuleContent, b: PageModuleContent): boolean =>
  JSON.stringify(withSortedKeys(a)) === JSON.stringify(withSortedKeys(b));

type InvalidContent = {
  /** 失敗の code。 */
  readonly error: "INVALID_CONTENT";
  /** 中身が定義に合わない場所。 */
  readonly data: {
    /** 合わない理由の並び。 */
    readonly issues: ContentIssue[];
  };
};

const checkContent = (
  kind: KindDefinition,
  content: PageModuleContent,
): InvalidContent | undefined => {
  const result = toContentSchema({
    fields: kind.fields,
    unknownKeys: "keep",
  }).safeParse(content);

  return result.success
    ? undefined
    : {
        error: "INVALID_CONTENT",
        data: {
          issues: result.error.issues
            .slice(0, MAX_ISSUES)
            .map(({ code, message, path }) => ({
              path: path.map((key) =>
                typeof key === "symbol" ? String(key) : key,
              ),
              code,
              message,
            })),
        },
      };
};

/** ページモジュールと種類の procedure を、状態ごと真似る作り物の server の応答を作る。 */
export const createPageModuleRoutes = ({
  kinds: kindSeeds = [],
  pageModules: pageModuleSeeds = [],
}: FakePageModuleState) => {
  let ticks = 0;

  const now = (): string => {
    const moment = new Date(FIRST_MOMENT + ticks * MINUTE).toISOString();

    ticks += 1;

    return moment;
  };

  let created = 0;

  const nextId = (): string => {
    created += 1;

    return `019a0000-0000-7000-8000-${String(created).padStart(12, "0")}`;
  };

  const kindsCreatedAt = now();
  const kinds = kindSeeds.map((seed) => kindDefinition.parse(seed));
  let pageModules: FakePageModule[] = pageModuleSeeds.map((seed) => {
    const moment = now();

    return {
      id: nextId(),
      kind: seed.kind,
      slug: seed.slug,
      title: seed.title,
      published: seed.published ?? false,
      publishedAt: seed.published === true ? moment : null,
      createdAt: moment,
      updatedAt: seed.updatedAt ?? moment,
      content: seed.content ?? {},
    };
  });
  const overrides: ReplyOverrides = {};

  const handle = <Path extends PageModulePath>(
    path: Path,
    success: (input: FakeInput<Path>) => PageModuleReplies[Path],
  ) => {
    const replyBeforeInput = ():
      | PageModuleReplies[Path]
      | Promise<PageModuleReplies[Path]>
      | undefined => {
      const override = overrides[path];

      overrides[path] = undefined;

      return override?.();
    };

    return Object.assign((input: FakeInput<Path>) => success(input), {
      replyBeforeInput,
    });
  };

  const findPage = (id: string): FakePageModule | undefined =>
    pageModules.find((page) => page.id === id.toLowerCase());

  const isSlugTaken = (slug: string, except?: string): boolean =>
    pageModules.some((page) => page.slug === slug && page.id !== except);

  const replacePage = (next: FakePageModule): FakePageModule => {
    pageModules = pageModules.map((page) =>
      page.id === next.id ? next : page,
    );

    return next;
  };

  const sorted = (): FakePageModule[] =>
    pageModules.toSorted(
      (a, b) =>
        a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
    );

  const kindDetailOf = ({ name, label, fields }: KindDefinition) => ({
    name,
    label,
    fields,
    createdAt: kindsCreatedAt,
    updatedAt: kindsCreatedAt,
  });

  return {
    routes: {
      "admin/session/get": handle("admin/session/get", () => ({
        output: { expiresAt: SESSION_EXPIRES_AT },
      })),
      "admin/kinds/list": handle("admin/kinds/list", () => ({
        output: { kinds: kinds.map((kind) => kindDetailOf(kind)) },
      })),
      "admin/kinds/get": handle("admin/kinds/get", (input) => {
        const kind = kinds.find(({ name }) => name === input.name);

        return kind === undefined
          ? { error: "NOT_FOUND" }
          : { output: kindDetailOf(kind) };
      }),
      "admin/pageModules/list": handle("admin/pageModules/list", () => ({
        output: { pageModules: sorted().map((page) => summaryOf(page)) },
      })),
      "admin/pageModules/get": handle("admin/pageModules/get", (input) => {
        const page = findPage(input.id);

        return page === undefined ? { error: "NOT_FOUND" } : { output: page };
      }),
      "admin/pageModules/create": handle(
        "admin/pageModules/create",
        (input) => {
          const kind = kinds.find(({ name }) => name === input.kind);

          if (kind === undefined) {
            return { error: "UNKNOWN_KIND" };
          }

          const invalid = checkContent(kind, input.content);

          if (invalid !== undefined) {
            return invalid;
          }

          if (isSlugTaken(input.slug)) {
            return { error: "SLUG_TAKEN" };
          }

          const moment = now();

          const page: FakePageModule = {
            id: nextId(),
            kind: input.kind,
            slug: input.slug,
            title: input.title,
            published: false,
            publishedAt: null,
            createdAt: moment,
            updatedAt: moment,
            content: input.content,
          };

          pageModules = [...pageModules, page];

          return { output: page };
        },
      ),
      "admin/pageModules/update": handle(
        "admin/pageModules/update",
        (input) => {
          const page = findPage(input.id);

          if (page === undefined) {
            return { error: "NOT_FOUND" };
          }

          const kind = kinds.find(({ name }) => name === page.kind);

          const invalid =
            kind === undefined ? undefined : checkContent(kind, input.content);

          if (invalid !== undefined) {
            return invalid;
          }

          if (isSlugTaken(input.slug, page.id)) {
            return { error: "SLUG_TAKEN" };
          }

          const changed =
            page.slug !== input.slug ||
            page.title !== input.title ||
            !sameContent(page.content, input.content);

          return {
            output: replacePage({
              ...page,
              slug: input.slug,
              title: input.title,
              content: input.content,
              updatedAt: changed ? now() : page.updatedAt,
            }),
          };
        },
      ),
      "admin/pageModules/publishedValues": handle(
        "admin/pageModules/publishedValues",
        ({ imageIds, tagIds }) => ({
          output: {
            images: Object.fromEntries(
              imageIds.map((id) => [id, { available: false as const }]),
            ),
            collections: Object.fromEntries(
              tagIds.map((id) => [id, { articles: [], total: 0 }]),
            ),
          },
        }),
      ),
      "admin/pageModules/publish": handle(
        "admin/pageModules/publish",
        (input) => {
          const page = findPage(input.id);

          return page === undefined
            ? { error: "NOT_FOUND" }
            : {
                output: summaryOf(
                  replacePage({
                    ...page,
                    published: true,
                    publishedAt: page.publishedAt ?? now(),
                  }),
                ),
              };
        },
      ),
      "admin/pageModules/unpublish": handle(
        "admin/pageModules/unpublish",
        (input) => {
          const page = findPage(input.id);

          return page === undefined
            ? { error: "NOT_FOUND" }
            : {
                output: summaryOf(
                  replacePage({ ...page, published: false, publishedAt: null }),
                ),
              };
        },
      ),
      "admin/pageModules/delete": handle(
        "admin/pageModules/delete",
        (input) => {
          const page = findPage(input.id);

          if (page === undefined) {
            return { error: "NOT_FOUND" };
          }

          pageModules = pageModules.filter(({ id }) => id !== page.id);

          return { output: undefined };
        },
      ),
    } satisfies FakeRoutes,
    pageModules: (): readonly FakePageModule[] => sorted(),
    replyNext: <Path extends PageModulePath>(
      path: Path,
      reply: NonNullable<ReplyOverrides[Path]>,
    ): void => {
      overrides[path] = reply;
    },
  };
};
