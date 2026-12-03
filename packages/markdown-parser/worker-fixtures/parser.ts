import { toString } from "mdast-util-to-string";

import { createMarkdownParser } from "@analemma/markdown-parser";

const { tree } = createMarkdownParser().parse(
  String.raw`&amp; &#x80; &#128512; &copy &#00000065; \* \&copy; ![&amp;](/a.png)`,
);

postMessage(toString(tree));
