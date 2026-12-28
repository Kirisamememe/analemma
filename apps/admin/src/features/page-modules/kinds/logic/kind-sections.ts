import { presetKinds } from "@analemma/contract";

const PRESET_NAMES = new Set(presetKinds.map(({ name }) => name));

type Named = {
  /** 種類の名前。 */
  readonly name: string;
};

/** CMS に組み込んだ種類と、公開サイトが送った種類。 */
export type KindSections<Kind extends Named> = {
  /** プリセットの種類(渡した順)。 */
  readonly presets: readonly Kind[];
  /** 公開サイトが定義した種類(渡した順)。 */
  readonly customs: readonly Kind[];
};

/** CMS に組み込んだ種類か。 */
export const isPresetKind = (name: string): boolean => PRESET_NAMES.has(name);

/** 種類を、プリセットと公開サイトが定義したものに分ける。 */
export const splitKinds = <Kind extends Named>(
  kinds: readonly Kind[],
): KindSections<Kind> => ({
  presets: kinds.filter(({ name }) => isPresetKind(name)),
  customs: kinds.filter(({ name }) => !isPresetKind(name)),
});

/** ページモジュールの件数を、種類の名前ごとに数える。 */
export const countByKind = (
  pageModules: readonly Record<"kind", string>[],
): ReadonlyMap<string, number> =>
  new Map(
    Array.from(
      Map.groupBy(pageModules, ({ kind }) => kind),
      ([kind, grouped]) => [kind, grouped.length],
    ),
  );
