import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "bun:test";
import { Profiler, type ProfilerOnRenderCallback, type ReactNode } from "react";

import { fieldDefinitions } from "@analemma/contract";

import { type EditorForm, useEditorForm } from "../../hooks/use-editor-form";
import { RepeatField } from "../repeat-field";

import { createTestApp } from "@/testing/create-test-app";
import { withAppProviders } from "@/testing/hook-wrappers";
import { kind, page } from "@/testing/page-module-samples";

afterEach(cleanup);

const [definition] = fieldDefinitions.parse([
  {
    type: "repeat",
    key: "items",
    label: "項目",
    fields: [{ type: "text", key: "text", label: "本文" }],
  },
]);

if (definition?.type !== "repeat") throw new Error("repeat の定義が要ります");

const renders: string[] = [];

const onRender: ProfilerOnRenderCallback = (id) => {
  renders.push(id);
};

const probe = (path: string): ReactNode => (
  <Profiler id={path} onRender={onRender}>
    <span>{path}</span>
  </Profiler>
);

const Repeat = ({
  count,
  onForm,
}: Record<"count", number> & {
  /** 現在のフォームを受け取る関数。 */
  onForm?: (form: EditorForm) => void;
}): ReactNode => {
  const { form, changed } = useEditorForm({
    kind: { ...kind, fields: [definition] },
    page: {
      ...page,
      content: {
        items: Array.from({ length: count }, (_, index) => ({
          text: String(index + 1),
        })),
      },
    },
    onSaved: () => undefined,
    onDeleted: () => undefined,
  });

  onForm?.(form);

  return (
    <form.AppForm>
      <RepeatField
        form={form}
        path="items"
        definition={definition}
        changed={changed}
      >
        {probe}
      </RepeatField>
    </form.AppForm>
  );
};

const setUp = async (count = 3) => {
  const app = createTestApp({ path: "/enroll", routes: {} });
  await app.router.load();
  const Providers = withAppProviders(app);
  let form: EditorForm | undefined;

  render(
    <Providers>
      <Repeat
        count={count}
        onForm={(current) => {
          form = current;
        }}
      />
    </Providers>,
  );

  const items = [...new Set(renders)];
  renders.length = 0;

  return {
    items,
    form: () => {
      if (form === undefined) throw new Error("フォームがありません");

      return form;
    },
    count: (item: string | undefined) =>
      renders.filter((id) => id === item).length,
  };
};

beforeEach(() => {
  renders.length = 0;
});

test("要素を足しても、前からある要素は、最後だったもののほかは描き直さない", async () => {
  const { items, count } = await setUp();
  const [first, second, third] = items;

  act(() => {
    screen.getByRole("button", { name: "項目を追加" }).click();
  });

  expect([count(first), count(second), count(third)]).toEqual([0, 0, 1]); // 3つ目は、下へ動かせるようになる
  expect(new Set(renders).size).toBe(2);
});

test("要素を下へ動かすと、入れ替わった2つだけを描き直す", async () => {
  const { items, count } = await setUp();
  const [first, second, third] = items;

  act(() => {
    screen.getByRole("button", { name: "項目 1 を下へ" }).click();
  });

  expect(count(first)).toBe(1);
  expect(count(second)).toBe(1);
  expect(count(third)).toBe(0);
});

test("100件目を足すと、追加のボタンを無効にして上限を伝え、足した要素のボタンへ focus を移す", async () => {
  await setUp(99);
  const add = screen.getByRole("button", { name: "項目を追加" });

  expect(add).toHaveProperty("disabled", false);
  expect(screen.getByRole("status").textContent).toBe("");
  act(() => {
    add.click();
  });

  expect(add).toHaveProperty("disabled", true);
  expect(screen.getByRole("status").textContent).toBe(
    "追加できるのは100件までです",
  );
  await waitFor(() => {
    expect(document.activeElement?.getAttribute("aria-label")).toBe(
      "項目 100 を上へ",
    );
  });
  act(() => {
    screen.getByRole("button", { name: "項目 100 を削除" }).click();
  });
  expect(add).toHaveProperty("disabled", false);
  expect(screen.getByRole("status").textContent).toBe("");
});

test("要素を削除すると、フォームの値から削除した要素の配下のキーを取り除く", async () => {
  const { form } = await setUp(2);
  const [first, second] = form().state.values.items["items"] ?? [];

  if (first === undefined || second === undefined) {
    throw new Error("要素が足りません");
  }

  expect(Object.keys(form().state.values.content)).toEqual([
    `items/${first}/text`,
    `items/${second}/text`,
  ]);

  act(() => {
    screen.getByRole("button", { name: "項目 1 を削除" }).click();
  });

  expect(form().state.values.items["items"]).toEqual([second]);
  expect(Object.keys(form().state.values.content)).toEqual([
    `items/${second}/text`,
  ]);
});
