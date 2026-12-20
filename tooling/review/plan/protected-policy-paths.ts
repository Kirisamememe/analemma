const PROTECTED_PATTERNS = [
  /(?:^|\/)(?:AGENTS|CLAUDE)\.md$/v,
  /^(?:oxlint(?:\.[^\/]+)?|commitlint)\.config\.[cm]?[jt]s$/v,
  /^tooling\/(?:lint|structure|git-hooks|ci|review\/plan)\//v,
  /^\.github\/workflows\//v,
  /^packages\/ui\//v,
];

/** 変更されたパスのうち、保護対象ファイルだけを返す。 */
export const findProtectedPolicyPaths = (paths: readonly string[]): string[] =>
  paths
    .filter((path) => PROTECTED_PATTERNS.some((pattern) => pattern.test(path)))
    .toSorted();
