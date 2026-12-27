import type {
  ApiQueryResult,
  QueryRetry,
} from "@/api/server-state/server-state";
import type { ArticleSummary } from "@/queries/articles-query";
import type { Tag } from "@/queries/tags-query";

/** 選べる固定タグと、そのタグを付けた公開中の記事。 */
export type CollectionChoice = {
  /** タグの ID。 */
  readonly id: string;
  /** タグの名前。 */
  readonly name: string;
  /** 新しい順の公開中の記事(読み込めていなければ undefined)。 */
  readonly articles: readonly ArticleSummary[] | undefined;
};

type Choices = {
  /** 選べる固定タグ(固定タグの並び順)。 */
  readonly choices: readonly CollectionChoice[];
};

type Named = {
  /** 選んであるタグの名前。 */
  readonly name: string;
};

/** 記事コレクションの欄が描く状態。 */
export type ArticleCollectionState =
  | {
      /** 読み込み中。 */
      readonly _tag: "Loading";
    }
  | ({
      /** タグを読み込めなかった。 */
      readonly _tag: "TagsFailed";
    } & QueryRetry)
  | {
      /** まだ選んでおらず、固定タグも無い。 */
      readonly _tag: "NoPinnedTags";
    }
  | ({
      /** まだ選んでいない。 */
      readonly _tag: "Unchosen";
    } & Choices)
  | ({
      /** 選んであるタグの固定が外れた。 */
      readonly _tag: "Unpinned";
    } & Named &
      Choices)
  | ({
      /** 選んであるタグがもう無い。 */
      readonly _tag: "Missing";
    } & Choices)
  | ({
      /** 選んであるタグの記事だけを読み込めなかった。 */
      readonly _tag: "ArticlesFailed";
    } & Named &
      Choices &
      QueryRetry)
  | ({
      /** 選んであるタグの記事を出せる。 */
      readonly _tag: "Chosen";
      /** 新しい順の公開中の記事。 */
      readonly articles: readonly ArticleSummary[];
    } & Named &
      Choices);

/** 欄の値と、読み込みの結果。 */
type Input = {
  /** 選んであるタグの ID(未選択なら null)。 */
  readonly value: string | null;
  /** タグの一覧。 */
  readonly tags: ApiQueryResult<Record<"tags", readonly Tag[]>>;
  /** 新しい順の記事の一覧。 */
  readonly articles: ApiQueryResult<
    Record<"articles", readonly ArticleSummary[]>
  >;
};

/** 選んであるタグと読み込みの結果から、記事コレクションの欄の状態を決める。 */
export const resolveArticleCollection = ({
  value,
  tags,
  articles,
}: Input): ArticleCollectionState => {
  if (tags._tag === "Loading") return tags;

  if (tags._tag === "Failed") return { ...tags, _tag: "TagsFailed" };

  const published =
    articles._tag === "Loaded"
      ? articles.data.articles.filter(({ status }) => status === "published")
      : undefined;

  const choices = tags.data.tags
    .filter((tag) => tag.pinned)
    .map(({ id, name }) => ({
      id,
      name,
      articles: published?.filter((article) =>
        article.tags.some((tag) => tag.id === id),
      ),
    }));

  if (value === null) {
    return choices.length === 0
      ? { _tag: "NoPinnedTags" }
      : { _tag: "Unchosen", choices };
  }

  const chosen = choices.find(({ id }) => id === value);

  if (chosen === undefined) {
    const unpinned = tags.data.tags.find(({ id }) => id === value);

    return unpinned === undefined
      ? { _tag: "Missing", choices }
      : { _tag: "Unpinned", name: unpinned.name, choices };
  }

  const { name } = chosen;

  if (articles._tag === "Failed") {
    return { ...articles, _tag: "ArticlesFailed", name, choices };
  }

  return chosen.articles === undefined
    ? { _tag: "Loading" }
    : { _tag: "Chosen", name, articles: chosen.articles, choices };
};
