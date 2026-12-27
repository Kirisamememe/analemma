import { afterEach, describe, expect, test } from "bun:test";

import { openMarkdownEditor } from "../open-markdown-editor";

import { BODY_IMAGE_STATES } from "@/testing/body-editor/body-image-states";

const NONCE = "TCb+Ev0J2gx/Lu27MmDFOg==";

const editorStyles = (): Element[] =>
  [...document.head.children].filter((added) =>
    added.textContent.includes(".cm-"),
  );

describe("本文のエディタを開く", () => {
  afterEach(() => {
    document.head.replaceChildren();
  });

  test("エディタの見た目の style 要素に、server が head に差し込んだ CSP の nonce を付ける", () => {
    const meta = document.createElement("meta");

    meta.name = "csp-nonce";
    meta.content = NONCE;
    document.head.append(meta);

    const editor = openMarkdownEditor({
      doc: "# 見出し",
      onChange: () => {},
      coveredBottom: () => null,
      images: new Map(),
      loadingImage: BODY_IMAGE_STATES.loading,
      onMissingImage: () => undefined,
    });

    const styles = editorStyles();

    editor.destroy();

    expect(styles.length).toBeGreaterThan(0);
    expect(styles.map((style) => style.getAttribute("nonce"))).toEqual(
      styles.map(() => NONCE),
    );
  });
});
