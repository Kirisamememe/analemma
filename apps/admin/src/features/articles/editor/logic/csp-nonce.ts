/** server が文書に差し込んだ、CSP の nonce を返す。 */
export const cspNonceOf = (root: Document): string =>
  root.querySelector<HTMLMetaElement>('meta[name="csp-nonce"]')?.content ?? "";
