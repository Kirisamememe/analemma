const PERIOD = /[.。]$/v;

/** 訳した文をつなぎ、2文以上になるときだけ、句点の無い文に句点を足す。 */
export const joinSentences = (sentences: readonly string[]): string => {
  const [first = "", ...rest] = sentences;

  if (rest.length === 0) return first;

  return sentences
    .map((sentence) => (PERIOD.test(sentence) ? sentence : `${sentence}。`))
    .reduce(
      (joined, sentence) =>
        joined + (joined.endsWith(".") ? " " : "") + sentence, // 英語の文の間には空白を置く
    );
};
