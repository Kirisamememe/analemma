import { spawnSync } from "node:child_process";

import { collectClassVocabulary } from "./class-usages";
import { collectVariantUsages, variantEntries } from "./component-usages";
import { collectComponents } from "./components";
import {
  findChangedRows,
  findNarrowEntries,
  formatRows,
  type VocabularyRow,
} from "./report";
import { readSourceTree, SOURCE_ROOTS } from "./source-tree";
import { indexUiModules } from "./ui-modules";

/** コミットの、使う所が狭い ui の語彙を集める。 */
export const analyzeRevision = async (
  root: string,
  revision: string,
): Promise<VocabularyRow[]> => {
  const tree = readSourceTree(root, revision);
  const modules = indexUiModules(tree.files);
  const components = collectComponents(tree.files, modules);
  const classes = await collectClassVocabulary(tree, root);

  return findNarrowEntries(
    [...variantEntries(components), ...classes.entries],
    [
      ...collectVariantUsages(tree.files, { components, modules }),
      ...classes.usages,
    ],
  );
};

/** 比べる2つのコミット。 */
export type RevisionRange = {
  /** 比べる元のコミット。 */
  readonly base: string;
  /** 比べる先のコミット。 */
  readonly head: string;
};

/** 変更で、使う所が狭くなった ui の語彙を、Markdown の表にする。 */
export const describeVocabularyChanges = async (
  root: string,
  { base, head }: RevisionRange,
): Promise<string | undefined> => {
  const diff = spawnSync(
    "git",
    ["diff", "--quiet", base, head, "--", ...SOURCE_ROOTS],
    { cwd: root, encoding: "utf8" },
  );

  if (diff.status === 0) {
    return undefined;
  }

  if (diff.status !== 1) {
    throw new Error(`git diff が失敗した:${diff.stderr}`);
  }

  const [before, after] = await Promise.all([
    analyzeRevision(root, base),
    analyzeRevision(root, head),
  ]);

  const rows = findChangedRows(before, after);

  return rows.length === 0 ? undefined : formatRows(rows);
};
