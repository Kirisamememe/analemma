import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, mock, spyOn, test } from "bun:test";
import { Profiler, type ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";
import * as uiForm from "@analemma/ui/primitives/form";

import {
  type UncommittedInputStore,
  useAppForm,
  useServerErrorStore,
  useUncommittedInputStore,
} from "@/components/forms";
import { renderWithI18n } from "@/testing/render-with-i18n";

afterEach(cleanup);

type Values = {
  /** タイトル。 */
  title: string;
  /** 本文。 */
  body: string;
  /** 件数。 */
  count: number | null;
  /** 季節。 */
  season: string | null;
  /** 公開日。 */
  date: string | null;
  /** 同意したか。 */
  agreed: boolean;
};

const FILLED: Values = {
  title: "お知らせ",
  body: "本文",
  count: 1,
  season: "spring",
  date: "2026-11-23",
  agreed: true,
};

const MISSING = "入力してください";

const required = ({ value }: Record<"value", unknown>) =>
  value === "" || value === null || value === false ? MISSING : undefined;

type ExampleProps = {
  /** フォーム外からの送信に使う ID。 */
  formId?: string;
  /** 最初に入れておく値。 */
  defaultValues: Values;
  /** 送った値を受け取る関数。 */
  onSubmit?: (values: Values) => undefined;
};

const Example = ({
  defaultValues,
  onSubmit,
  formId,
}: ExampleProps): ReactNode => {
  const form = useAppForm({
    canSubmitWhenInvalid: true,
    defaultValues,
    onSubmit: ({ value }) => {
      onSubmit?.(value);
    },
  });

  return (
    <form.AppForm>
      <form.Form id={formId}>
        <form.AppField name="title" validators={{ onSubmit: required }}>
          {(field) => <field.TextField isRequired label="タイトル" />}
        </form.AppField>
        <form.AppField name="body" validators={{ onSubmit: required }}>
          {(field) => <field.TextArea isRequired label="本文" />}
        </form.AppField>
        <form.AppField name="count" validators={{ onSubmit: required }}>
          {(field) => <field.NumberField isRequired label="件数" />}
        </form.AppField>
        <form.AppField name="season" validators={{ onSubmit: required }}>
          {(field) => (
            <field.Select
              isRequired
              label="季節"
              options={[{ value: "spring", label: "春" }]}
            />
          )}
        </form.AppField>
        <form.AppField name="date" validators={{ onSubmit: required }}>
          {(field) => <field.DateField isRequired label="公開日" />}
        </form.AppField>
        <form.AppField name="agreed" validators={{ onSubmit: required }}>
          {(field) => <field.Checkbox isRequired label="同意する" />}
        </form.AppField>
        {formId === undefined && <Button type="submit">保存</Button>}
      </form.Form>
      {formId !== undefined && (
        <Button form={formId} type="submit">
          保存
        </Button>
      )}
    </form.AppForm>
  );
};

const CASES: readonly {
  /** テスト名に使う入力欄の名前。 */
  readonly kind: string;
  /** 空にする値。 */
  readonly empty: Partial<Values>;
  /** focus を受け取る要素を探す関数。 */
  readonly target: () => HTMLElement;
}[] = [
  {
    kind: "1行の入力欄",
    empty: { title: "" },
    target: () => screen.getByRole("textbox", { name: "タイトル" }),
  },
  {
    kind: "長いテキストの入力欄",
    empty: { body: "" },
    target: () => screen.getByRole("textbox", { name: "本文" }),
  },
  {
    kind: "数値の入力欄",
    empty: { count: null },
    target: () => screen.getByRole("textbox", { name: "件数" }),
  },
  {
    kind: "Select のボタン",
    empty: { season: null },
    target: () => screen.getByRole("button", { name: /季節/v }),
  },
  {
    kind: "日付の最初の欄",
    empty: { date: null },
    target: () => screen.getByRole("spinbutton", { name: /month.*公開日/v }),
  },
  {
    kind: "Checkbox",
    empty: { agreed: false },
    target: () => screen.getByRole("checkbox", { name: "同意する" }),
  },
];

const nextFrame = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });

describe("TanStack Form につないだフォーム", () => {
  test.each(CASES)(
    "送信の検証で止まったら、誤りのある$kindへ focus を移すこと",
    async ({ empty, target }) => {
      const onSubmit = mock((_values: Values) => undefined);

      renderWithI18n(
        <Example defaultValues={{ ...FILLED, ...empty }} onSubmit={onSubmit} />,
      );
      await userEvent.click(screen.getByRole("button", { name: "保存" }));

      await waitFor(() => {
        expect(document.activeElement).toBe(target());
      });
      expect(screen.getByText(MISSING)).toBeDefined();
      expect(onSubmit).not.toHaveBeenCalled();
    },
  );

  test("誤りの欄が複数あれば、画面の上にある欄へ focus を移すこと", async () => {
    renderWithI18n(
      <Example defaultValues={{ ...FILLED, title: "", agreed: false }} />,
    );
    await userEvent.click(screen.getByRole("button", { name: "保存" }));

    await waitFor(() => {
      expect(document.activeElement).toBe(
        screen.getByRole("textbox", { name: "タイトル" }),
      );
    });
  });

  test("検証を通って送ったら、focus を動かさないこと", async () => {
    const onSubmit = mock((_values: Values) => undefined);

    renderWithI18n(<Example defaultValues={FILLED} onSubmit={onSubmit} />);
    const save = screen.getByRole("button", { name: "保存" });

    await userEvent.click(save);
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(FILLED);
    });
    await nextFrame();

    expect(document.activeElement).toBe(save);
  });
});

test("フォーム外の保存ボタンでも誤りのある欄に戻り、修正した値を送れる", async () => {
  const submit = mock((_values: Values) => undefined);
  renderWithI18n(
    <Example
      defaultValues={{ ...FILLED, title: "" }}
      formId="external-save"
      onSubmit={submit}
    />,
  );
  const save = screen.getByRole("button", { name: "保存" });
  const title = screen.getByRole("textbox", { name: "タイトル" });
  await userEvent.click(save);
  await waitFor(() => {
    expect(document.activeElement).toBe(title);
  });
  expect(submit).not.toHaveBeenCalled();
  await userEvent.type(title, "お知らせ");
  await userEvent.click(save);
  await waitFor(() => {
    expect(submit).toHaveBeenCalledWith(FILLED);
  });
});

test("server が値を断ったら、送り終えたときに最初の誤りの欄へ focus を移し、断られなければ動かさない", async () => {
  const replies = [{ slug: "重複しています。" }, {}];

  const Refused = (): ReactNode => {
    const serverErrors = useServerErrorStore();

    const form = useAppForm({
      canSubmitWhenInvalid: true,
      defaultValues: { title: "紹介", slug: "about" },
      onSubmit: async () => {
        serverErrors.clearAll();
        await Promise.resolve();
        serverErrors.replace(replies.shift() ?? {});
      },
    });

    return (
      <form.AppForm>
        <form.Form serverErrors={serverErrors}>
          <form.AppField name="title">
            {(field) => <field.TextField isRequired label="タイトル" />}
          </form.AppField>
          <form.AppField name="slug">
            {(field) => <field.TextField isRequired label="slug" />}
          </form.AppField>
          <Button type="submit">保存</Button>
        </form.Form>
      </form.AppForm>
    );
  };

  renderWithI18n(<Refused />);

  const save = screen.getByRole("button", { name: "保存" });
  const slug = screen.getByRole("textbox", { name: "slug" });

  await userEvent.click(save);
  await waitFor(() => {
    expect(document.activeElement === slug).toBe(true);
  });

  await userEvent.click(save);
  await waitFor(() => {
    expect(screen.queryByText("重複しています。")).toBeNull();
    expect(slug.hasAttribute("readonly")).toBe(false);
  });
  expect(document.activeElement === save).toBe(true);
});

test("serverErrors の反映と消去で該当する欄だけを再レンダリングし、フォーム全体や無関係な欄を再レンダリングしない", async () => {
  const counts = new Map<string, number>();

  const count = (id: string) => {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  };

  const { Form } = uiForm;
  using formSpy = spyOn(uiForm, "Form").mockImplementation((props) => {
    count("form");

    return Form(props);
  });

  const ServerErrorExample = (): ReactNode => {
    const serverErrors = useServerErrorStore();

    const form = useAppForm({
      defaultValues: { slug: "about", title: "紹介" },
    });

    return (
      <form.AppForm>
        <form.Form serverErrors={serverErrors}>
          <Profiler id="slug" onRender={count}>
            <form.AppField
              name="slug"
              listeners={{
                onChange: () => {
                  serverErrors.clearFor("slug");
                },
              }}
            >
              {(field) => <field.TextField isRequired label="slug" />}
            </form.AppField>
          </Profiler>
          <Profiler id="title" onRender={count}>
            <form.AppField name="title">
              {(field) => <field.TextField isRequired label="タイトル" />}
            </form.AppField>
          </Profiler>
          <Button
            onPress={() => {
              serverErrors.replace({ slug: "重複しています。" });
            }}
          >
            断る
          </Button>
        </form.Form>
      </form.AppForm>
    );
  };

  renderWithI18n(<ServerErrorExample />);

  const slug = screen.getByRole("textbox", { name: "slug" });
  const slugBefore = counts.get("slug") ?? 0;
  const titleBefore = counts.get("title") ?? 0;
  const formBefore = counts.get("form") ?? 0;

  expect(formSpy).toHaveBeenCalled();
  expect(titleBefore).toBeGreaterThan(0);

  await userEvent.click(screen.getByRole("button", { name: "断る" }));
  await screen.findByText("重複しています。");

  const slugAfterError = counts.get("slug") ?? 0;

  expect(slugAfterError).toBeGreaterThan(slugBefore);
  expect(counts.get("title") ?? 0).toBe(titleBefore);
  expect(counts.get("form") ?? 0).toBe(formBefore);

  await userEvent.type(slug, "-2");
  expect(screen.queryByText("重複しています。")).toBeNull();
  expect(counts.get("slug") ?? 0).toBeGreaterThan(slugAfterError);
  expect(counts.get("title") ?? 0).toBe(titleBefore);
  expect(counts.get("form") ?? 0).toBe(formBefore);
});

test("NumberField で未確定入力を開始・確定しても、フォーム全体と無関係な入力欄を再レンダリングしない", async () => {
  const counts = new Map<string, number>();

  const count = (id: string) => {
    counts.set(id, (counts.get(id) ?? 0) + 1);
  };

  const originalForm = uiForm.Form;

  const formSpy = spyOn(uiForm, "Form").mockImplementation((props) => {
    count("form");

    return originalForm(props);
  });

  let store: UncommittedInputStore | undefined;

  const UncommittedExample = ({
    onStore,
  }: Record<"onStore", (next: UncommittedInputStore) => void>): ReactNode => {
    const uncommittedInputs = useUncommittedInputStore();

    onStore(uncommittedInputs);

    const initialCount: number | null = 7;

    const form = useAppForm({
      defaultValues: { count: initialCount, title: "" },
      onSubmit: () => undefined,
    });

    return (
      <form.AppForm>
        <form.Form uncommittedInputs={uncommittedInputs}>
          <form.AppField name="count">
            {(field) => <field.NumberField label="件数" />}
          </form.AppField>
          <Profiler id="title" onRender={count}>
            <form.AppField name="title">
              {(field) => <field.TextField label="タイトル" />}
            </form.AppField>
          </Profiler>
          <button type="button">外</button>
        </form.Form>
      </form.AppForm>
    );
  };

  try {
    renderWithI18n(
      <UncommittedExample
        onStore={(next) => {
          store = next;
        }}
      />,
    );

    const input = screen.getByRole("textbox", { name: "件数" });
    const formBefore = counts.get("form") ?? 0;
    const titleBefore = counts.get("title") ?? 0;

    expect(formSpy).toHaveBeenCalled();
    expect(titleBefore).toBeGreaterThan(0);

    await userEvent.type(input, "{End}2");
    expect(store?.hasAny()).toBe(true);
    expect(counts.get("form") ?? 0).toBe(formBefore);
    expect(counts.get("title") ?? 0).toBe(titleBefore);

    await userEvent.click(screen.getByRole("button", { name: "外" }));
    expect(store?.hasAny()).toBe(false);
    expect(counts.get("form") ?? 0).toBe(formBefore);
    expect(counts.get("title") ?? 0).toBe(titleBefore);
  } finally {
    formSpy.mockRestore();
  }
});
