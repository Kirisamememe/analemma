import { cleanup, render } from "@testing-library/react";
import { describe, expect, test } from "bun:test";
import type { ComponentProps, ReactNode } from "react";

import { Text } from "@analemma/ui/typography";

import { Center } from "../center";
import { Grid } from "../grid";
import { HStack } from "../h-stack";
import { Overlay } from "../overlay";
import { VStack } from "../v-stack";
import { ZStack } from "../z-stack";

/** 描いた要素の名前と属性。 */
type Rendered = {
  /** 要素の名前。 */
  tag: string;
  /** 要素の属性。 */
  attributes: Record<string, string>;
};

const renderOne = (node: ReactNode): Rendered => {
  const { container } = render(node);
  const element = container.firstElementChild;

  const attributes = Object.fromEntries(
    [...(element?.attributes ?? [])].map(({ name, value }) => [name, value]),
  );

  cleanup();

  return { tag: element?.tagName.toLowerCase() ?? "", attributes };
};

const attributesOnEveryElement = <As extends string>(
  draw: (as: As | undefined) => ReactNode,
  elements: readonly As[],
): Record<string, string> => {
  const { attributes } = renderOne(draw(undefined));

  expect(elements.map((as) => renderOne(draw(as)))).toEqual(
    elements.map((tag) => ({ tag, attributes })),
  );

  return attributes;
};

describe("描く要素を選べる部品", () => {
  test("HStack はどの要素で描いても、同じ属性と class を付けること", () => {
    const attributes = attributesOnEveryElement(
      (as: ComponentProps<typeof HStack>["as"]) => (
        <HStack
          aria-busy
          aria-hidden
          aria-label="並び"
          as={as}
          className="min-w-0"
          gap={3}
          id="row"
        >
          中身
        </HStack>
      ),
      [
        "div",
        "span",
        "ul",
        "ol",
        "li",
        "fieldset",
        "article",
        "figcaption",
        "header",
        "section",
      ],
    );

    expect(attributes).toMatchObject({
      id: "row",
      "aria-busy": "true",
      "aria-hidden": "true",
      "aria-label": "並び",
    });
    expect(attributes["class"]).toContain("min-w-0");
  });

  test("VStack はどの要素で描いても、同じ属性と class を付けること", () => {
    const attributes = attributesOnEveryElement(
      (as: ComponentProps<typeof VStack>["as"]) => (
        <VStack
          aria-hidden
          aria-label="縦の並び"
          aria-labelledby="heading"
          as={as}
          className="min-w-0"
          role="alert"
          tabIndex={-1}
        >
          中身
        </VStack>
      ),
      [
        "div",
        "span",
        "section",
        "main",
        "aside",
        "nav",
        "ul",
        "ol",
        "dl",
        "label",
        "output",
      ],
    );

    expect(attributes).toMatchObject({
      "aria-hidden": "true",
      "aria-label": "縦の並び",
      "aria-labelledby": "heading",
      role: "alert",
      tabindex: "-1",
    });
    expect(attributes["class"]).toContain("min-w-0");
  });

  test("Grid はどの要素で描いても、同じ class を付けること", () => {
    const attributes = attributesOnEveryElement(
      (as: ComponentProps<typeof Grid>["as"]) => (
        <Grid as={as} className="min-w-0" gap={2}>
          中身
        </Grid>
      ),
      ["div", "span", "ul", "ol", "section"],
    );

    expect(attributes["class"]).toContain("min-w-0");
  });

  test("Center はどの要素で描いても、同じ属性と class を付けること", () => {
    const attributes = attributesOnEveryElement(
      (as: ComponentProps<typeof Center>["as"]) => (
        <Center aria-hidden as={as} className="min-w-0">
          中身
        </Center>
      ),
      ["div", "span", "output"],
    );

    expect(attributes).toMatchObject({ "aria-hidden": "true" });
    expect(attributes["class"]).toContain("min-w-0");
  });

  test("ZStack はどの要素で描いても、同じ属性と class を付けること", () => {
    const attributes = attributesOnEveryElement(
      (as: ComponentProps<typeof ZStack>["as"]) => (
        <ZStack aria-hidden as={as} className="min-w-0" inert>
          中身
        </ZStack>
      ),
      ["div", "span", "figure"],
    );

    expect(attributes).toMatchObject({ "aria-hidden": "true", inert: "" });
    expect(attributes["class"]).toContain("min-w-0");
  });

  test("Overlay はどの要素で描いても、同じ属性と class を付けること", () => {
    const attributes = attributesOnEveryElement(
      (as: ComponentProps<typeof Overlay>["as"]) => (
        <Overlay aria-hidden as={as} className="min-w-0" id="badge">
          中身
        </Overlay>
      ),
      ["div", "span"],
    );

    expect(attributes).toMatchObject({ "aria-hidden": "true", id: "badge" });
    expect(attributes["class"]).toContain("min-w-0");
  });

  test("Text はどの要素で描いても、同じ属性と class を付けること", () => {
    const attributes = attributesOnEveryElement(
      (as: ComponentProps<typeof Text>["as"]) => (
        <Text
          aria-hidden
          as={as}
          className="min-w-0"
          id="note"
          lang="en"
          role="alert"
          title="補足"
        >
          中身
        </Text>
      ),
      ["p", "span", "div", "output"],
    );

    expect(attributes).toMatchObject({
      "aria-hidden": "true",
      id: "note",
      lang: "en",
      role: "alert",
      title: "補足",
    });
    expect(attributes["class"]).toContain("min-w-0");
  });
});
