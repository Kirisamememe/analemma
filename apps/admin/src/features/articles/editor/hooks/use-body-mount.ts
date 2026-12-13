import { useState } from "react";

import {
  type BodyMount,
  type BodyMountOptions,
  createBodyMount,
} from "@/features/articles/editor/create-body-mount";

/** 本文のエディタを画面に付け外しする操作を、最初に描いたときに1つ作る。 */
export const useBodyMount = (options: BodyMountOptions): BodyMount => {
  const [mount] = useState(() => createBodyMount(options));

  return mount;
};
