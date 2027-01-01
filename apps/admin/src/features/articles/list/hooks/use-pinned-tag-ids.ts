import { useSharedApiData } from "@/api/server-state/use-shared-api-data";
import { useTags } from "@/components/tags/hooks/use-tags";

const NO_IDS: readonly string[] = [];

/** 固定タグの ID の集合を読む。 */
export const usePinnedTagIds = (): ReadonlySet<string> => {
  const tags = useTags("articles");

  const ids = useSharedApiData(
    tags._tag === "Loaded"
      ? tags.data.tags.filter(({ pinned }) => pinned).map(({ id }) => id)
      : NO_IDS,
  );

  return new Set(ids); // 普通のタグの並びだけが変わったときは、前と同じ集合になる
};
