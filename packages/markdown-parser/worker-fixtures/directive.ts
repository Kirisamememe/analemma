import {
  directiveHeader,
  markdownSyntax,
} from "@analemma/markdown-parser/syntax";

const source = '::image{title="&copy / &copy=a / &#128 / &copy; ©"}';
const node = markdownSyntax.parse(source).topNode.firstChild;

postMessage(
  node === null
    ? null
    : directiveHeader(node, (from, to) => source.slice(from, to)).attributes[
        "title"
      ],
);
