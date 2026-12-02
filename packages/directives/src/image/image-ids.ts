import { createMarkdownParser, directiveUses } from "@analemma/markdown-parser";

import { IMAGE_DIRECTIVE, imageIdOf, imageSyntax } from "./image-directive";

const parser = createMarkdownParser({ directives: [imageSyntax] });

/** 本文の文字列から、本文が使っている画像の ID を集める。 */
export const imageIds = (source: string): string[] => [
  ...new Set(
    directiveUses(parser.parse(source))
      .filter(({ name }) => name === IMAGE_DIRECTIVE)
      .map((use) => imageIdOf(use)),
  ),
];
