import { afterEach, describe, expect, test } from "bun:test";

import { cspNonceOf } from "../csp-nonce";

const addNonceMeta = (content: string): void => {
  const meta = document.createElement("meta");

  meta.name = "csp-nonce";
  meta.content = content;
  document.head.append(meta);
};

describe("CSP の nonce", () => {
  afterEach(() => {
    document.head.replaceChildren();
  });

  test("server が head に差し込んだ meta の値を返す", () => {
    addNonceMeta("TCb+Ev0J2gx/Lu27MmDFOg==");

    expect(cspNonceOf(document)).toBe("TCb+Ev0J2gx/Lu27MmDFOg==");
  });

  test("meta が無ければ(開発のサーバーなど)、空の文字を返す", () => {
    expect(cspNonceOf(document)).toBe("");
  });
});
