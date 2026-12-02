import { type RefObject, useState } from "react";

import { clearImageFilter, updateImageFilter } from "../logic/image-filter";

import type { ImageListOptions } from "@/queries/images-query";

/** 画面内の state で画像の絞り込みと並び順を保つ。 */
export const useImageFilter = (all?: RefObject<HTMLButtonElement | null>) => {
  const [options, setOptions] = useState<ImageListOptions>({});

  const change = (
    update: (current: ImageListOptions) => ImageListOptions,
  ): void => {
    setOptions((current) => updateImageFilter(current, update));
  };

  const clear = (): void => {
    setOptions((current) => clearImageFilter(current));
    all?.current?.focus();
  };

  return { options, change, clear };
};
