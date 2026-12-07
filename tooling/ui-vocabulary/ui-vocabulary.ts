import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { parseArgs } from "node:util";

import { analyzeRevision, describeVocabularyChanges } from "./analyze";
import { formatRows } from "./report";

const repoRoot = join(import.meta.dirname, "../..");

const { values } = parseArgs({
  options: {
    base: { type: "string" },
    head: { type: "string", default: "HEAD" },
  },
});

const { base, head } = values;

if (base === undefined) {
  const rows = await analyzeRevision(repoRoot, head);

  process.stdout.write(
    `${formatRows(rows)}\n\n${String(rows.length)} 件(ui の package の外の1か所だけで使う語彙と、どこでも使わない語彙)\n`,
  );
} else {
  const mergeBase = spawnSync("git", ["merge-base", base, head], {
    cwd: repoRoot,
    encoding: "utf8",
  });

  if (mergeBase.status === 0) {
    const table = await describeVocabularyChanges(repoRoot, {
      base: mergeBase.stdout.trim(),
      head,
    });

    process.stdout.write(
      `${table ?? `${base} から分かれた後の変更で、1か所だけで使うか、どこでも使わなくなった語彙は無い。`}\n`,
    );
  } else {
    process.stderr.write(`git merge-base が失敗した:${mergeBase.stderr}`);
    process.exitCode = 2;
  }
}
