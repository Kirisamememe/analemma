import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, test } from "bun:test";
import { createRef } from "react";

import { Center } from "../center";
import { Cluster } from "../cluster";
import { Heading } from "../heading";
import { Text } from "../text";

describe("layout 部品の ref と属性", () => {
  afterEach(cleanup);

  test("Center は div 要素に ref を渡すこと", () => {
    const ref = createRef<HTMLDivElement>();

    render(
      <Center className={["min-w-0", "shrink-0"]} ref={ref} width="page">
        中身
      </Center>,
    );

    expect(ref.current?.tagName).toBe("DIV");
  });

  test("Heading は id と level に応じた見出し要素に ref を渡すこと", () => {
    const ref = createRef<HTMLHeadingElement>();

    render(
      <Heading
        className={["min-w-0", "text-start"]}
        id="year-2026"
        level={2}
        numeric
        ref={ref}
      >
        2026年
      </Heading>,
    );

    expect(ref.current?.tagName).toBe("H2");
    expect(ref.current?.id).toBe("year-2026");
  });

  test("Text は as に応じた要素へ ref と属性を渡すこと", () => {
    const spanRef = createRef<HTMLSpanElement>();
    const divRef = createRef<HTMLDivElement>();
    const outputRef = createRef<HTMLOutputElement>();

    render(
      <>
        <Text
          as="span"
          className={["shrink-0", "min-w-0"]}
          ref={spanRef}
          title="補足"
          variant="caption-bold"
        >
          語句
        </Text>
        <Text
          as="div"
          className={["min-w-0"]}
          ref={divRef}
          role="alert"
          tone="warning"
        >
          注意
        </Text>
        <Text as="output" ref={outputRef} variant="caption">
          3件
        </Text>
      </>,
    );

    expect(spanRef.current?.tagName).toBe("SPAN");
    expect(spanRef.current?.title).toBe("補足");
    expect(divRef.current?.tagName).toBe("DIV");
    expect(divRef.current?.getAttribute("role")).toBe("alert");
    expect(outputRef.current?.tagName).toBe("OUTPUT");
  });

  test("Cluster は gapX と gapY を受け取って描画できること", () => {
    const ref = createRef<HTMLDivElement>();

    render(
      <Cluster gapX={4} gapY={2} ref={ref}>
        <span>A</span>
        <span>B</span>
      </Cluster>,
    );

    expect(ref.current?.tagName).toBe("DIV");
  });
});
