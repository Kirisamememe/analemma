import {
  collectReferences,
  linkTarget,
  markdownSyntax,
} from "@analemma/markdown-parser/syntax";

const source = "[文字][A&amp;B]\n\n[a&amp;b]: /a";
const tree = markdownSyntax.parse(source);
const text = (from: number, to: number): string => source.slice(from, to);
const definitions = collectReferences(tree, text);
const link = tree.topNode.getChild("Paragraph")?.getChild("Link");

postMessage(
  link ? linkTarget(link, { definitions, text })?.reference?.label : null,
);
