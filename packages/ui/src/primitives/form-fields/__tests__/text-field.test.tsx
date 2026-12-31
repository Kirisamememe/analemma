import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";

import { Form } from "@analemma/ui/primitives/form";
import { TextField } from "@analemma/ui/primitives/form-fields/text-field";

afterEach(cleanup);

describe("TextField", () => {
  test("server が断った入力のエラーメッセージを、入力欄の説明として読み上げる", () => {
    render(
      <Form
        onSubmit={() => undefined}
        validationErrors={{ name: "この名前は使えません" }}
      >
        <TextField label="パスキーの名前" name="name" />
      </Form>,
    );

    expect(
      screen.getByRole("textbox", {
        name: "パスキーの名前",
        description: "この名前は使えません",
      }),
    ).toBeDefined();
  });
});
