import { imageId } from "@analemma/contract";

import type {
  BodyImage,
  BodyImageMap,
} from "@/features/articles/editor/logic/body-editor";
import { toBodyImage } from "@/features/articles/editor/logic/body-image";
import type { AdminImage } from "@/queries/image-query";

/** 本文に描くのに使う、画像のプロパティ。 */
export type StoredImage = Pick<AdminImage, "id" | "alt" | "deliveryImages">;

/** 本文の画像の一覧を作るときに渡すもの。 */
export type BodyImagesOptions = {
  /** ID で指定した画像を読む関数。 */
  readonly load: (ids: readonly string[]) => Promise<readonly StoredImage[]>;
  /** 無い画像の代わりに描く画像。 */
  readonly missing: BodyImage;
  /** 一覧に画像が増えたときに、新しい一覧を受け取る関数。 */
  readonly onChange: (images: BodyImageMap) => void;
};

/** 本文に書いた画像の ID から、描く画像を引く一覧。 */
export type BodyImages = {
  /** 今の一覧を返す。 */
  readonly current: () => BodyImageMap;
  /** 一覧に無かった ID の画像を読む。 */
  readonly request: (id: string) => void;
  /** 読んである画像を、読み直さずに一覧に足す。 */
  readonly put: (image: StoredImage) => void;
};

/** 本文に現れた画像の ID を、足りない分だけまとめて読み、描く画像の一覧に足していく。 */
export const createBodyImages = ({
  load,
  missing,
  onChange,
}: BodyImagesOptions): BodyImages => {
  let images: BodyImageMap = new Map();
  let waiting: string[] = [];
  let isLoading = false;
  const seen = new Set<string>(); // 読んだか読んでいる ID と、画像の ID の形でない ID

  const add = (
    ids: readonly string[],
    loaded: readonly StoredImage[],
  ): void => {
    const byId = new Map(loaded.map((image) => [image.id, image]));

    const drawable = ids.flatMap((id) => {
      const found = byId.get(id.toLowerCase());
      const image = found === undefined ? missing : toBodyImage(found);

      return image === undefined ? [] : [[id, image] as const];
    });

    if (drawable.length === 0) return;

    images = new Map([...images, ...drawable]);
    onChange(images);
  };

  const loadWaiting = async (): Promise<void> => {
    const ids = waiting;

    if (isLoading || ids.length === 0) return;

    waiting = [];
    isLoading = true;

    const loaded = await load(ids).catch(() => undefined);

    isLoading = false;

    if (loaded === undefined) {
      for (const id of ids) seen.delete(id); // 次に描くときに、読み直す
    } else {
      add(ids, loaded);
    }

    await loadWaiting();
  };

  return {
    current: () => images,
    put: (image) => {
      if (toBodyImage(image) === undefined) return; // 配信用の画像がまだ無ければ、描くときに読む

      seen.add(image.id);
      add([image.id], [image]);
    },
    request: (id) => {
      if (seen.has(id)) return;

      seen.add(id);

      if (!imageId.safeParse(id).success) {
        queueMicrotask(() => {
          add([id], []); // エディタの更新の途中で呼ばれるので、終わってから渡す
        });

        return;
      }

      waiting.push(id);

      if (waiting.length === 1) {
        queueMicrotask(() => {
          void loadWaiting();
        });
      }
    },
  };
};
