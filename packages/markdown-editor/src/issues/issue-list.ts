import { type ChangeDesc, StateEffect, StateField } from "@codemirror/state";

import type { MarkdownIssue } from "@analemma/markdown-parser";

/** 本文の誤りの一覧を、状態に書く effect。 */
export const setIssues = StateEffect.define<readonly MarkdownIssue[]>();

/** 誤りの位置を、本文の変更に合わせて移す。 */
export const mapIssues = (
  issues: readonly MarkdownIssue[],
  changes: ChangeDesc,
): readonly MarkdownIssue[] =>
  changes.empty
    ? issues
    : issues.map((issue) => {
        const start = changes.mapPos(issue.start, 1);

        return {
          ...issue,
          start,
          end: Math.max(start, changes.mapPos(issue.end, -1)),
        };
      });

/** 本文の誤りの一覧を持つ、状態の field。 */
export const issueList = StateField.define<readonly MarkdownIssue[]>({
  create: () => [],
  update: (value, transaction) =>
    transaction.effects.reduce(
      (current, effect) => (effect.is(setIssues) ? effect.value : current),
      mapIssues(value, transaction.changes),
    ),
});
