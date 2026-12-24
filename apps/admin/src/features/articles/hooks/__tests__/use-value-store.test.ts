import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";

import { useValueStore } from "../use-value-store";

import { createBodyMount } from "@/features/articles/editor/create-body-mount";
import type { BodyEditorOptions } from "@/features/articles/editor/logic/body-editor";
import { BODY_IMAGE_STATES } from "@/testing/body-editor/body-image-states";
import {
  EMPTY_SELECTION_AND_HISTORY,
  IDLE_FORMAT_COMMANDS,
} from "@/testing/idle-format-commands";

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
});

test("付け外しの操作が持つ値が変わったら、新しい値を返す", () => {
  const changes: BodyEditorOptions[] = [];
  const text = { value: "# 冬" };

  const mount = createBodyMount({
    doc: text.value,
    open: (options) => {
      changes.push(options);

      return {
        ...IDLE_FORMAT_COMMANDS,
        ...EMPTY_SELECTION_AND_HISTORY,
        focus: () => undefined,
        insertImage: () => undefined,
        source: document.createElement("div"),
        wysiwyg: document.createElement("div"),
        value: () => text.value,
        length: () => text.value.length,
        isChanged: () => false,
        moveTo: () => undefined,
        setSourceWrapping: () => undefined,
        markSaved: () => undefined,
        setImages: () => undefined,
        firstHeading: () => null,
        setFirstHeading: () => undefined,
        destroy: () => undefined,
      };
    },
    session: { touch: () => undefined, connect: () => () => undefined },
    loadImages: () => Promise.resolve([]),
    imageStates: BODY_IMAGE_STATES,
    fields: {
      read: () => ({
        slug: "",
        title: "",
        datetime: null,
        coverImageId: null,
        summary: "",
      }),
      writeTitle: () => undefined,
    },
  });

  const { result } = renderHook(() => ({
    length: useValueStore(mount.length),
    wrapping: useValueStore(mount.sourceWrapping),
  }));

  expect(result.current).toEqual({ length: 3, wrapping: true });

  const host = document.createElement("div");
  document.body.append(host);
  mount.source(host);
  text.value = "# 冬の朝";

  act(() => {
    changes[0]?.onChange();
  });

  act(() => {
    mount.setSourceWrapping(false);
  });

  expect(result.current).toEqual({ length: 5, wrapping: false });
});
