import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";
import { createRef } from "react";

import { Center } from "../center";
import { Grid } from "../grid";
import { Overlay } from "../overlay";
import { ZStack } from "../z-stack";

describe("layout の中央寄せ・格子・重ね合わせ部品", () => {
  afterEach(cleanup);

  test("Center は as に応じた要素へ ref と aria-hidden を渡すこと", () => {
    const divRef = createRef<HTMLDivElement>();
    const outputRef = createRef<HTMLOutputElement>();

    render(
      <>
        <Center aria-hidden className={["shrink-0"]} ref={divRef}>
          アイコン
        </Center>
        <Center as="output" inline ref={outputRef}>
          公開中
        </Center>
      </>,
    );

    expect(divRef.current?.tagName).toBe("DIV");
    expect(divRef.current?.getAttribute("aria-hidden")).toBe("true");
    expect(outputRef.current?.tagName).toBe("OUTPUT");
  });

  test("Grid は as に応じた要素へ ref を渡し gap・gapX・gapY を受け取れること", () => {
    const ref = createRef<HTMLUListElement>();

    render(
      <Grid as="ul" className={["min-w-0"]} gapX={3} gapY={2} ref={ref}>
        <li>A</li>
        <li>B</li>
      </Grid>,
    );

    expect(ref.current?.tagName).toBe("UL");
  });

  test("ZStack は as に応じた要素へ ref と属性を渡すこと", () => {
    const ref = createRef<HTMLSpanElement>();

    render(
      <ZStack
        align="center"
        as="span"
        className={["shrink-0"]}
        inline
        ref={ref}
      >
        <span>下</span>
        <span>上</span>
      </ZStack>,
    );

    expect(ref.current?.tagName).toBe("SPAN");
  });

  test("Overlay は placement・align・interactive・id・ref を渡すこと", () => {
    const ref = createRef<HTMLDivElement>();

    render(
      <Overlay
        align="center"
        id="badge-layer"
        interactive
        placement="top-end"
        ref={ref}
      >
        <span>バッジ</span>
      </Overlay>,
    );

    expect(ref.current?.tagName).toBe("DIV");
    expect(ref.current?.id).toBe("badge-layer");
  });
});
