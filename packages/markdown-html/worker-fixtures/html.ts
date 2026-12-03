import { createMarkdown, toHtml } from "@analemma/markdown-html";

const markdown = createMarkdown();

const document = markdown.parse(
  String.raw`&amp; &#x80; &#128512; &copy &#00000065; \* \&copy;`,
);

postMessage(toHtml(markdown.render(document).tree));
