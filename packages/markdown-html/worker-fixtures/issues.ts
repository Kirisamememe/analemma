import { createMarkdown } from "@analemma/markdown-html";

const markdown = createMarkdown();

const document = markdown.parse(
  '> <span\n> class="x">本文</span>\n\n::video{#v}',
);

postMessage(markdown.findIssues(document));
