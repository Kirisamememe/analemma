import { type ReactNode, useState } from "react";

import { ArticleCollectionPanel } from "../ui/article-collection/article-collection-panel";
import { resolveArticleCollection } from "./logic/article-collection-state";

import { useAppContext } from "@/api/app-context";
import { useApiQuery } from "@/api/server-state/server-state";
import {
  useChangedLabel,
  useIsSubmitting,
  useServerError,
} from "@/components/forms";
import { LISTED_ARTICLES_KEY } from "@/queries/article-list-keys";
import { loadListedArticles } from "@/queries/articles-query";
import { loadTags, tagsQueryKey } from "@/queries/tags-query";

/** 記事コレクションの項目に渡す値。 */
type Props = {
  /** 誤りを購読する項目の場所。 */
  name: string;
  /** 項目のラベル。 */
  label: string;
  /** 必須の項目か。 */
  required: boolean;
  /** 操作する項目と、そこまでの group や repeat の要素名。 */
  target: string;
  /** 固定タグを管理する画面の行き先。 */
  manageTagsHref: string;
  /** 選んであるタグの ID(未選択なら null)。 */
  value: string | null;
  /** 選んだタグの ID を受け取る関数(外したら null)。 */
  onChange: (value: string | null) => void;
};

/** 固定タグを1つ選び、公開サイトに渡す記事の一覧を決める項目。 */
export const ArticleCollectionField = ({
  name,
  label,
  required,
  target,
  manageTagsHref,
  value,
  onChange,
}: Props): ReactNode => {
  const { api } = useAppContext();
  const [now] = useState(() => new Date());

  const tags = useApiQuery({ key: tagsQueryKey(), load: () => loadTags(api) });

  const articles = useApiQuery({
    key: LISTED_ARTICLES_KEY,
    load: () => loadListedArticles(api),
  });

  return (
    <ArticleCollectionPanel
      changedLabel={useChangedLabel(name)}
      error={useServerError(name)}
      isDisabled={useIsSubmitting()}
      label={label}
      manageTagsHref={manageTagsHref}
      now={now}
      state={resolveArticleCollection({ value, tags, articles })}
      required={required}
      target={target}
      value={value}
      onChange={onChange}
    />
  );
};
