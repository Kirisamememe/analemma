import type { MarkdownIssue } from "@analemma/markdown-parser";

import type { ResolvedDirective } from "../directives/directive-placeholders";
import { type DocumentInput, toDocumentHast } from "../document-hast";
import { schemaFor } from "../sanitize/clean-html";
import { findDisallowedHtml } from "./disallowed-html";
import { createApartReader } from "./read-apart";

const faultsOf = ({
  node,
  resolution: { fault },
}: ResolvedDirective): MarkdownIssue[] =>
  fault === undefined
    ? []
    : [
        {
          code: fault.code,
          start: node.position?.start.offset ?? 0,
          end: node.position?.end.offset ?? 0,
          values: fault.values ?? {},
        },
      ];

const distinct = (issues: readonly MarkdownIssue[]): MarkdownIssue[] => [
  ...new Map(
    issues.map((issue) => [
      `${issue.code}:${String(issue.start)}:${String(issue.end)}:${JSON.stringify(issue.values)}`,
      issue,
    ]),
  ).values(),
];

/** 解析した本文の、解析の誤りと、HTML にするときの誤りを、本文の順に返す。 */
export const findIssues = (input: DocumentInput): readonly MarkdownIssue[] => {
  const { document } = input;
  const { children, placeholders, resolved, tag } = toDocumentHast(input);
  const readApart = createApartReader(document.tree);

  const undrawn = resolved.flatMap(({ node, resolution }) =>
    resolution.render === undefined ? [readApart(node)] : [],
  );

  const context = { source: document.source, schema: schemaFor(tag) };

  const fragments = [
    children,
    ...placeholders.map((placeholder) => placeholder.children),
    ...undrawn,
  ];

  return distinct([
    ...document.issues,
    ...resolved.flatMap((directive) => faultsOf(directive)),
    ...fragments.flatMap((fragment) => findDisallowedHtml(fragment, context)),
  ]).toSorted((first, second) => first.start - second.start);
};
