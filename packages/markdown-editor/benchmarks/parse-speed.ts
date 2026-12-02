import { TreeFragment } from "@lezer/common";

import { markdownSyntax } from "@analemma/markdown-parser/syntax";

import { type BodyKind, makeBody } from "./samples";

const RUNS = 31;

const BODIES: readonly (readonly [string, BodyKind, number])[] = [
  ["文章が主", "prose", 10_000],
  ["文章とブロックの混在", "mixed", 50_000],
  ["ブロックだらけ", "blocks", 50_000],
];

const median = (measure: () => number): string => {
  const times = Array.from({ length: RUNS }, measure).toSorted(
    (first, second) => first - second,
  );

  return (times[Math.floor(RUNS / 2)] ?? 0).toFixed(2);
};

const timeOf = (run: () => unknown): number => {
  const start = performance.now();

  run();

  return performance.now() - start;
};

process.stdout.write(`中央値(ms)。${String(RUNS)}回。\n`);

for (const [label, kind, length] of BODIES) {
  const source = makeBody(kind, length);
  const at = Math.floor(source.length / 2);
  const typed = `${source.slice(0, at)}あ${source.slice(at)}`;

  const fragments = TreeFragment.applyChanges(
    TreeFragment.addTree(markdownSyntax.parse(source)),
    [{ fromA: at, toA: at, fromB: at, toB: at + 1 }],
  );

  process.stdout.write(
    `${[
      `${label}(${String(source.length)}字)`,
      `全体を読む ${median(() => timeOf(() => markdownSyntax.parse(source)))}`,
      `1文字打った後に読み直す ${median(() => timeOf(() => markdownSyntax.parse(typed, fragments)))}`,
    ].join("  ")}\n`,
  );
}
