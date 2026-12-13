import { createMarkdownEditor } from "@analemma/markdown-editor";

import { cspNonceOf } from "@/app/csp-nonce";
import type { OpenBodyEditor } from "@/features/articles/editor/logic/body-editor";

/** 本文のエディタを、この文書の CSP の nonce を渡して開く。 */
export const openMarkdownEditor: OpenBodyEditor = (options) =>
  createMarkdownEditor({ ...options, cspNonce: cspNonceOf(document) });
