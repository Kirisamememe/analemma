import type { PhrasingContent } from "@analemma/markdown-parser/syntax";

/** セルの中の、同じ見た目で続く文字。 */
export type Run = {
  /** 文字。 */
  readonly text: string;
  /** 付ける class。 */
  readonly names: readonly string[];
};

const CLASSES: Readonly<Record<string, string>> = {
  strong: "mde-strong",
  emphasis: "mde-emphasis",
  delete: "mde-strike",
  inlineCode: "mde-code",
  footnoteReference: "mde-footnote",
  link: "mde-link",
  linkReference: "mde-link",
};

/** 公開用と同じセルの中身に、WYSIWYG エディタの見た目を付ける。 */
export const cellRuns = (
  children: readonly PhrasingContent[],
  source: string,
): Run[] => {
  const runs: Run[] = [];

  const original = (node: PhrasingContent): string =>
    source.slice(node.position?.start.offset, node.position?.end.offset);

  const draw = (node: PhrasingContent, inherited: readonly string[]): void => {
    if (
      (node.type === "link" || node.type === "linkReference") &&
      node.children.every(
        (child) => child.type === "text" && original(child).trim() === "",
      )
    ) {
      runs.push({ text: original(node), names: inherited });
      return;
    }

    const marked = CLASSES[node.type];
    const names = marked === undefined ? inherited : [...inherited, marked];

    if ("children" in node) {
      for (const child of node.children) {
        draw(child, names);
      }
    } else {
      const text = "value" in node ? node.value : original(node);

      if (text !== "") {
        runs.push({ text, names });
      }
    }
  };

  for (const node of children) {
    draw(node, []);
  }

  return runs;
};
