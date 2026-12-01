import type { Root } from "mdast";
import { directiveFromMarkdown } from "mdast-util-directive";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { directive } from "micromark-extension-directive";
import { gfm } from "micromark-extension-gfm";

const { flow } = directive();
const BLOCK_DIRECTIVES = flow === undefined ? {} : { flow };

/** 本文の文字列を、構文木にする。 */
export const readSyntax = (source: string): Root =>
  fromMarkdown(source, {
    extensions: [gfm({ singleTilde: false }), BLOCK_DIRECTIVES],
    mdastExtensions: [gfmFromMarkdown(), directiveFromMarkdown()],
  });
