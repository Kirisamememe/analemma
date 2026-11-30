import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState, type ReactNode } from "react";

import { Button } from "@analemma/ui/primitives/button";
import { Notice } from "@analemma/ui/primitives/notice";

import { useAppForm } from "@/components/forms";

const FormExample = (): ReactNode => {
  const [savedTitle, setSavedTitle] = useState<string>();

  const form = useAppForm({
    canSubmitWhenInvalid: true,
    defaultValues: { title: "" },
    validators: {
      onSubmitAsync: ({ value }) =>
        Promise.resolve(
          value.title === "お知らせ"
            ? { fields: { title: "このタイトルはすでに使われています" } }
            : undefined,
        ),
    },
    onSubmit: ({ value }) => {
      setSavedTitle(value.title);
    },
  });

  return (
    <form.Subscribe selector={(state) => state.isSubmitting}>
      {(isSubmitting) => (
        <form.AppForm>
          <form.Form>
            <form.AppField
              name="title"
              validators={{
                onBlur: ({ value }) =>
                  value.trim() === ""
                    ? "タイトルを入力してください"
                    : undefined,
              }}
            >
              {(field) => (
                <field.TextField
                  description="「お知らせ」は使用済みのタイトルです"
                  isRequired
                  label="タイトル"
                />
              )}
            </form.AppField>
            <Button
              pendingLabel="処理中"
              isPending={isSubmitting}
              type="submit"
            >
              保存
            </Button>
            {savedTitle !== undefined && (
              <Notice tone="success">「{savedTitle}」を保存しました。</Notice>
            )}
          </form.Form>
        </form.AppForm>
      )}
    </form.Subscribe>
  );
};

const meta = {
  title: "components/Form",
  component: FormExample,
  parameters: { stage: "fill" },
} satisfies Meta<typeof FormExample>;

export default meta;

type Story = StoryObj<typeof meta>;

export const TextField: Story = {};
