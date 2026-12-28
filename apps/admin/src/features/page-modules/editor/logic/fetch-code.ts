const toCamelCase = (name: string): string =>
  name.replaceAll(/-(?<head>[a-z0-9])/gv, (_, head: string) =>
    head.toUpperCase(),
  );

/** 取得のコードに入れる値。 */
type Input = {
  /** 種類の名前。 */
  readonly kind: string;
  /** 入力中の slug。 */
  readonly slug: string;
};

/** 公開サイトでページモジュールを取得するコードを作る。 */
export const toFetchCode = ({ kind, slug }: Input): string =>
  `pageModules.get(${toCamelCase(kind)}, ${JSON.stringify(slug === "" ? "slug" : slug)})`;
