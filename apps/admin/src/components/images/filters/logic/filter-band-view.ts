import type { ApiQueryResult } from "@/api/server-state/server-state";

/** 絞り込みバーで絞り込む一覧の状態。 */
export type FilteredList = "waiting" | "failed" | "ready";

/** 絞り込みバーの表示を決める、取得と条件の状態。 */
type BandState = {
  /** 絞り込む一覧が、最初の結果を待っているか、読み込めなかったか、出ているか。 */
  readonly list: FilteredList;
  /** タグの取得の結果。 */
  readonly tags: ApiQueryResult<unknown>["_tag"];
  /** タグか枚数を読み込めなかったか。 */
  readonly hasFailed: boolean;
  /** 枚数の集計が一度でも届いたか。 */
  readonly isCounted: boolean;
  /** 絞り込んでいないのに、画像が1枚も無いか。 */
  readonly isEmpty: boolean;
  /** 2つ以上のタグで絞り込んでいるか。 */
  readonly hasMultipleTags: boolean;
};

/** 絞り込みバーの表示。 */
export type FilterBandView =
  | {
      /** skeleton を出す。 */
      readonly _tag: "Skeleton";
    }
  | {
      /** 何も出さない。 */
      readonly _tag: "Hidden";
    }
  | {
      /** 絞り込みバーを出す。 */
      readonly _tag: "Band";
      /** タグの列を出すか。 */
      readonly showsRail: boolean;
      /** 状態の絞り込みと並び順の行を出すか。 */
      readonly showsConditions: boolean;
      /** 読み込めなかったことの知らせを出すか。 */
      readonly showsFailure: boolean;
    };

/** 取得と条件の状態から、画像の一覧の絞り込みバーに何を出すかを決める。 */
export const filterBandView = ({
  list,
  tags,
  hasFailed,
  isCounted,
  isEmpty,
  hasMultipleTags,
}: BandState): FilterBandView => {
  const hasTags = tags === "Loaded";
  const isRailReady = hasTags && isCounted;

  if (list === "waiting") return { _tag: "Skeleton" };

  if (list === "ready" && !hasFailed && !isRailReady) {
    return { _tag: "Skeleton" };
  }

  const showsConditions = isCounted && (hasMultipleTags ? hasTags : !isEmpty);
  const showsFailure = hasFailed && list === "ready"; // 一覧も読み込めなければ、一覧の知らせにまとめる

  if (!showsConditions && !showsFailure) return { _tag: "Hidden" };

  return {
    _tag: "Band",
    showsRail: isRailReady && showsConditions,
    showsConditions,
    showsFailure,
  };
};
