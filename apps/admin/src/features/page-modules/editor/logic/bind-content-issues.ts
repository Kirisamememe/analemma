import type { FieldDefinition, contentIssues } from "@analemma/contract";

import type { FlatContent } from "./flat-content";

type ContentIssue = ReturnType<typeof contentIssues.parse>[number];

type Submission = {
  /** 送ったときの種類の定義の項目。 */
  readonly fields: readonly FieldDefinition[];
  /** 送ったときの repeat ごとの要素の ID の並び。 */
  readonly items: FlatContent["items"];
};

type BoundIssue = {
  /** フォームの項目のキーと repeat の要素の ID の並び。 */
  readonly location: string[];
  /** 画像の選択ボタンに出す誤りか。 */
  readonly image?: true;
  /** この場所に結びつけた中身の issue。 */
  readonly issue: ContentIssue;
};

const findLocation = (
  submission: Submission,
  path: ContentIssue["path"],
): Omit<BoundIssue, "issue"> | undefined => {
  let { fields } = submission;
  const location: string[] = [];
  let offset = 0;

  while (offset < path.length) {
    const key = path[offset];
    const field = fields.find((candidate) => candidate.key === key);

    if (field === undefined) return undefined;

    location.push(field.key);
    offset += 1;

    if (offset === path.length) {
      return field.type === "image" ? { location, image: true } : { location };
    }

    if (field.type === "group") {
      fields = field.fields;
      continue;
    }

    if (field.type === "repeat") {
      const index = path[offset];
      const ids = submission.items[location.join("/")];
      const id = typeof index === "number" ? ids?.[index] : undefined;

      if (id === undefined) return undefined;

      location.push(id);
      offset += 1;
      fields = field.fields;
      continue;
    }

    return undefined;
  }

  return location.length > 0 ? { location } : undefined;
};

/** 中身の issue を、送ったときのフォームの場所に結びつける。 */
export const bindContentIssues = (
  submission: Submission,
  issues: readonly ContentIssue[],
) => {
  const bound: BoundIssue[] = [];
  const unbound: ContentIssue[] = [];

  for (const issue of issues) {
    const location = findLocation(submission, issue.path);

    if (location === undefined) {
      unbound.push(issue);
    } else {
      bound.push({ ...location, issue });
    }
  }

  return { bound, unbound };
};
