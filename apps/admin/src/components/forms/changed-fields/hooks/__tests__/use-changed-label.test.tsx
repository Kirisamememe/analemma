import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";
import type { ReactNode } from "react";

import { ChangedFieldsContext } from "../changed-fields-context";
import { useChangedLabel } from "../use-changed-label";

import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

const Label = ({ name }: Record<"name", string>): ReactNode => (
  <output aria-label={name}>{useChangedLabel(name)}</output>
);

const labelOf = (name: string) =>
  screen.getByRole("status", { name }).textContent;

test("変えた欄だけに文言を返し、元に戻ると消す", () => {
  const listeners = new Set<() => void>();
  let changed = "";

  const change = (name: string) => {
    act(() => {
      changed = name;

      for (const listener of listeners) {
        listener();
      }
    });
  };

  renderWithI18n(
    <ChangedFieldsContext
      value={{
        isChanged: (name) => name === changed,
        subscribe: (listener) => {
          listeners.add(listener);

          return () => {
            listeners.delete(listener);
          };
        },
      }}
    >
      <Label name="title" />
      <Label name="slug" />
    </ChangedFieldsContext>,
    "ja",
  );

  change("title");
  expect(labelOf("title")).toBe("変更あり");
  expect(labelOf("slug")).toBe("");

  change("");
  expect(labelOf("title")).toBe("");
});

test("変えたかを答える store が無いフォームでは、文言を返さない", () => {
  renderWithI18n(<Label name="title" />, "ja");
  expect(labelOf("title")).toBe("");
});
