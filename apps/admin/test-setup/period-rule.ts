const SENTENCE_START = /(?<=[。．｡！？])(?=.)/sv;
const PERIOD = /[.。．｡]$/v;
const SENTENCE_END = /[。．｡！？]$/v;

/** 日本語か中国語の文言が、1文なら句点で終わらず、2文以上なら最後の文も閉じているか。 */
export const followsPeriodRule = (text: string): boolean =>
  text.split(SENTENCE_START).length === 1
    ? !PERIOD.test(text)
    : SENTENCE_END.test(text);
