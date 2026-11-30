import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test } from "bun:test";
import { Profiler, type ProfilerOnRenderCallback, type ReactNode } from "react";

import { fieldDefinitions } from "@analemma/contract";

import { useEditorForm } from "../../hooks/use-editor-form";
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

const Repeat = ({ count }: Record<"count", number>): ReactNode => {
  const { form, errors, changed } = useEditorForm({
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

  return (
    <RepeatField
      form={form}
      path="items"
      definition={definition}
      changed={changed}
      errors={errors}
    >
      {probe}
    </RepeatField>
  );
};

const setUp = async (count = 3) => {
  const app = createTestApp({ path: "/enroll", routes: {} });
  await app.router.load();
  const Providers = withAppProviders(app);

  render(
    <Providers>
      <Repeat count={count} />
    </Providers>,
  );

  const items = [...new Set(renders)];
  renders.length = 0;

  return {
    items,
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
