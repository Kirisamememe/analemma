import type { SourceFile } from "../source-file";
import { localImportsOf } from "./local-imports";

/** 直下のフォルダを feature とし、feature の間の依存の循環を許さない場所。 */
export const FEATURE_ROOTS = [
  "apps/server/src/features/",
  "packages/contract/src/",
];

const TESTS = "/__tests__/";

/** ある feature から、ほかの feature への import。 */
type FeatureImport = {
  /** import するファイルの feature のフォルダ。 */
  readonly from: string;
  /** import される feature のフォルダ。 */
  readonly to: string;
  /** 報告に使う、import するファイルと import 先。 */
  readonly label: string;
};

const featureOf = (path: string): string | undefined => {
  const root = FEATURE_ROOTS.find((directory) => path.startsWith(directory));

  if (root === undefined) {
    return undefined;
  }

  const [name, ...rest] = path.slice(root.length).split("/");

  return rest.length === 0 ? undefined : `${root}${name}`;
};

const reachableFrom = (
  imports: readonly FeatureImport[],
  start: string,
): ReadonlySet<string> => {
  const reached = new Set([start]);

  for (const current of reached) {
    for (const { from, to } of imports) {
      if (from === current) {
        reached.add(to);
      }
    }
  }

  return reached;
};

/** feature の間の依存の循環に入る import を、`ファイル -> import 先` の形で返す。 */
export const findFeatureCycles = (sources: readonly SourceFile[]): string[] => {
  const features = new Set(
    sources.flatMap(({ path }) => featureOf(path) ?? []),
  );

  const featureContaining = (target: string): string | undefined =>
    [...features].find(
      (feature) => target === feature || target.startsWith(`${feature}/`),
    );

  const imports = sources
    .filter(({ path }) => !path.includes(TESTS))
    .flatMap((source): FeatureImport[] => {
      const from = featureOf(source.path);

      if (from === undefined) {
        return [];
      }

      return localImportsOf(source).flatMap((target) => {
        const to = featureContaining(target);

        return to === undefined || to === from
          ? []
          : [{ from, to, label: `${source.path} -> ${target}` }];
      });
    });

  return imports
    .filter(({ from, to }) => reachableFrom(imports, to).has(from))
    .map(({ label }) => label);
};
