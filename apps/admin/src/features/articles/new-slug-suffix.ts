const SUFFIX_BYTES = 4;

/** slug の末尾につける、小文字の16進8桁の乱数を作る。 */
export const newSlugSuffix = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(SUFFIX_BYTES)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
