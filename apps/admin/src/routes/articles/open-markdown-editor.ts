import { imageBlock, imageDrawing } from "@analemma/directives/editor";
import { createMarkdownEditor } from "@analemma/markdown-editor";

import { cspNonceOf } from "@/app/csp-nonce";
import type {
  BodyImageMap,
  OpenBodyEditor,
} from "@/features/articles/editor/logic/body-editor";

/** 本文のエディタを、この文書の CSP の nonce と、画像の directive の描き方を渡して開く。 */
export const openMarkdownEditor: OpenBodyEditor = ({
  images,
  loadingImage,
  onMissingImage,
  ...options
}) => {
  const drawings = (drawn: BodyImageMap) => [
    imageDrawing({
      images: drawn,
      loading: loadingImage,
      onMissing: onMissingImage,
    }),
  ];

  const editor = createMarkdownEditor({
    ...options,
    directives: drawings(images),
    cspNonce: cspNonceOf(document),
  });

  return {
    ...editor,
    insertImage: (id, caption) => {
      editor.insertBlock(imageBlock(id, caption));
    },
    setImages: (next) => {
      editor.setDirectives(drawings(next));
    },
  };
};
