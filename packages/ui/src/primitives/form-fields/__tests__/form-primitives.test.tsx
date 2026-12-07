import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";
import { createRef } from "react";

import { Fieldset } from "../fieldset";
import { Label } from "../label";
import { Legend } from "../legend";

describe("フォームの基本部品", () => {
  afterEach(cleanup);

  test("Label は htmlFor・id・ref を label 要素へ渡し、variant=none でも描画できること", () => {
    const labelRef = createRef<HTMLLabelElement>();
    const plainRef = createRef<HTMLLabelElement>();

    render(
      <>
        <Label
          className={["shrink-0", "text-fg"]}
          htmlFor="title-input"
          id="title-label"
          ref={labelRef}
        >
          タイトル
        </Label>
        <Label ref={plainRef} variant="none">
          選択肢
        </Label>
      </>,
    );

    expect(labelRef.current?.tagName).toBe("LABEL");
    expect(labelRef.current?.htmlFor).toBe("title-input");
    expect(labelRef.current?.id).toBe("title-label");
    expect(plainRef.current?.tagName).toBe("LABEL");
  });

  test("Fieldset は isDisabled・isInvalid・inert・ARIA 属性・ref を fieldset 要素へ渡すこと", () => {
    const fieldsetRef = createRef<HTMLFieldSetElement>();

    render(
      <Fieldset
        aria-describedby="group-error"
        aria-labelledby="group-title"
        className={["contents"]}
        id="group-fieldset"
        inert
        isDisabled
        isInvalid
        ref={fieldsetRef}
        tabIndex={-1}
      >
        <Legend id="group-title">見出し</Legend>
      </Fieldset>,
    );

    expect(fieldsetRef.current?.tagName).toBe("FIELDSET");
    expect(fieldsetRef.current?.id).toBe("group-fieldset");
    expect(fieldsetRef.current?.disabled).toBe(true);
    expect(fieldsetRef.current?.dataset["invalid"]).toBe("true");
    expect(fieldsetRef.current?.getAttribute("aria-labelledby")).toBe(
      "group-title",
    );
    expect(fieldsetRef.current?.getAttribute("aria-describedby")).toBe(
      "group-error",
    );
    expect(fieldsetRef.current?.tabIndex).toBe(-1);
  });

  test("Legend は id・ref・className を legend 要素へ渡すこと", () => {
    const legendRef = createRef<HTMLLegendElement>();

    render(
      <Fieldset>
        <Legend
          className={["pb-1.5"]}
          id="section-legend"
          ref={legendRef}
          variant="section"
        >
          基本情報
        </Legend>
      </Fieldset>,
    );

    expect(legendRef.current?.tagName).toBe("LEGEND");
    expect(legendRef.current?.id).toBe("section-legend");
  });
});
