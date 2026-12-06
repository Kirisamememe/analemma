import { render } from "@testing-library/react";
import { describe, expect, test } from "bun:test";
import { createRef } from "react";

import { Center } from "../center";
import { Heading } from "../heading";
import { Text } from "../text";

describe("layout 部品の ref", () => {
  test("Center は div 要素に ref を渡すこと", () => {
    const ref = createRef<HTMLDivElement>();

    render(
      <Center className={["min-w-0", "shrink-0"]} ref={ref} width="page">
        中身
      </Center>,
    );

    expect(ref.current?.tagName).toBe("DIV");
  });

  test("Heading は level に応じた見出し要素に ref を渡すこと", () => {
    const ref = createRef<HTMLHeadingElement>();

    render(
      <Heading className={["min-w-0", "text-start"]} level={2} ref={ref}>
        見出し
      </Heading>,
    );

    expect(ref.current?.tagName).toBe("H2");
  });

  test("Text は as に応じた要素へ ref を渡すこと", () => {
    const spanRef = createRef<HTMLSpanElement>();
    const divRef = createRef<HTMLDivElement>();

    render(
      <>
        <Text as="span" className={["shrink-0", "min-w-0"]} ref={spanRef}>
          語句
        </Text>
        <Text as="div" className={["min-w-0"]} ref={divRef}>
          段落
        </Text>
      </>,
    );

    expect(spanRef.current?.tagName).toBe("SPAN");
    expect(divRef.current?.tagName).toBe("DIV");
  });
});
