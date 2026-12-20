/** server のソースと一緒に置いたファイルを、応答の本文に使える形で開く。 */
export const openSourceFile = (url: URL): Blob => Bun.file(url);
