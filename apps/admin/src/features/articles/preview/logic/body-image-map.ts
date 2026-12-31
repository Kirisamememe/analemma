import { imageId } from "@analemma/contract";

import {
  type BodyImage,
  type BodyImageStates,
  type StoredImage,
  toBodyImage,
} from "@/features/articles/body-images/logic/body-image";

/** 描く画像を引く一覧を作るときに渡すもの。 */
type BodyImageSource = {
  /** 本文に書いた画像の ID。 */
  readonly ids: readonly string[];
  /** 読んだ画像(読み終えていなければ undefined)。 */
  readonly loaded: readonly StoredImage[] | undefined;
  /** 画像を出せない間に描くプレースホルダー画像。 */
  readonly states: BodyImageStates;
};

/** 本文に書いた画像の ID から、描く画像を引く一覧を作る。 */
export const toBodyImageMap = ({
  ids,
  loaded,
  states,
}: BodyImageSource): ReadonlyMap<string, BodyImage> => {
  const byId = new Map(loaded?.map((image) => [image.id, image]));

  return new Map(
    ids.map((id) => {
      if (!imageId.safeParse(id).success) return [id, states.missing];

      if (loaded === undefined) return [id, states.loading]; // 読めなかった画像も、無いとは限らない

      return [id, toBodyImage(byId.get(id.toLowerCase()), states)];
    }),
  );
};
