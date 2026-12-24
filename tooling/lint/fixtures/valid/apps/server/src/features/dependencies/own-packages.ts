import type { ContractOutputs } from "@analemma/contract";
import type { ImageDirectiveOptions } from "@analemma/directives";
import type { MarkdownDocument } from "@analemma/markdown-parser";
import type { DirectiveUse } from "@analemma/markdown-parser/syntax";

/** feature が参照する、自作の package の型。 */
export type OwnPackages = [
  ContractOutputs,
  ImageDirectiveOptions,
  MarkdownDocument,
  DirectiveUse,
];
