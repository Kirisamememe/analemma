import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { useBodyMount } from "../use-body-mount";

import type { BodyMountOptions } from "@/features/articles/editor/create-body-mount";
import { BODY_IMAGE_STATES } from "@/testing/body-editor/body-image-states";
import {
  EMPTY_SELECTION_AND_HISTORY,
  IDLE_FORMAT_COMMANDS,
} from "@/testing/idle-format-commands";

afterEach(cleanup);

const OPTIONS: BodyMountOptions = {
  doc: "# 冬の朝\n\n書き始め",
  open: () => ({
    ...IDLE_FORMAT_COMMANDS,
    ...EMPTY_SELECTION_AND_HISTORY,
    focus: () => undefined,
    insertImage: () => undefined,
    source: document.createElement("div"),
    wysiwyg: document.createElement("div"),
    value: () => "",
    length: () => 0,
    isChanged: () => false,
    moveTo: () => undefined,
    setSourceWrapping: () => undefined,
    markSaved: () => undefined,
    setImages: () => undefined,
    firstHeading: () => null,
    setFirstHeading: () => undefined,
    destroy: () => undefined,
  }),
  session: {
    touch: () => undefined,
    connect: () => () => undefined,
  },
  loadImages: () => Promise.resolve([]),
  imageStates: BODY_IMAGE_STATES,
  fields: {
    read: () => ({
      slug: "winter-morning",
      title: "冬の朝",
      datetime: null,
      coverImageId: null,
      summary: "",
    }),
    writeTitle: () => undefined,
  },
};

describe("useBodyMount", () => {
  test("再レンダリングしても、同じ操作を返す", () => {
    const { result, rerender } = renderHook(() => useBodyMount(OPTIONS));
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
  });
});
