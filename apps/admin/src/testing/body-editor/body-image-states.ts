import type {
  BodyImage,
  BodyImageStates,
} from "@/features/articles/body-images/logic/body-image";

const picture = (name: string): BodyImage => ({
  src: `/states/${name}.svg`,
  width: 1200,
  height: 800,
  alt: name,
});

/** 画像を出せない間に描く、見本の絵。 */
export const BODY_IMAGE_STATES: BodyImageStates = {
  missing: picture("missing"),
  loading: picture("loading"),
  converting: picture("converting"),
  failed: picture("failed"),
};
