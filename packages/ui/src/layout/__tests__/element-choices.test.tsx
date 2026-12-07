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

/** 描いた要素の名前と、class を除いた属性。 */
type Rendered = {
  /** 要素の名前。 */
  tag: string;
  /** class を除いた属性。 */
  attributes: Record<string, string>;
};

/** 選んだ要素と、要素を受け取る ref で、部品を描く。 */
type Draw<As extends string> = (
  as: As | undefined,
  ref: (element: HTMLElement | null) => void,
) => ReactNode;

const renderOne = <As extends string>(
  draw: Draw<As>,
  as: As | undefined,
): Rendered => {
  const drawn: Rendered[] = [];

  render(
    draw(as, (element) => {
      if (element === null) {
        return;
      }

      drawn.push({
        tag: element.tagName.toLowerCase(),
        attributes: Object.fromEntries(
          [...element.attributes]
            .filter(({ name }) => name !== "class")
            .map(({ name, value }) => [name, value]),
        ),
      });
    }),
  );

  cleanup();

  return drawn[0] ?? { tag: "", attributes: {} };
};

const attributesOnEveryElement = <As extends string>(
  draw: Draw<As>,
  elements: Record<NoInfer<As>, true>,
): Record<string, string> => {
  const choices = Object.keys(elements).filter((name): name is As =>
    Object.hasOwn(elements, name),
  );

  const { attributes } = renderOne(draw, undefined);

  expect(choices.map((as) => renderOne(draw, as))).toEqual(
    choices.map((tag) => ({ tag, attributes })),
  );

  return attributes;
};

describe("描く要素を選べる部品", () => {
  test("HStack は選んだ要素で描き、どの要素でも同じ属性を付けること", () => {
    const attributes = attributesOnEveryElement(
      (as: ComponentProps<typeof HStack>["as"], ref) => (
        <HStack
          aria-busy
          aria-hidden
          aria-label="並び"
          as={as}
          gap={3}
          id="row"
          ref={ref}
        >
          中身
        </HStack>
      ),
      {
        div: true,
        span: true,
        ul: true,
        ol: true,
        li: true,
        fieldset: true,
        article: true,
        figcaption: true,
        header: true,
        section: true,
      },
    );

    expect(attributes).toEqual({
      id: "row",
      "aria-busy": "true",
      "aria-hidden": "true",
      "aria-label": "並び",
    });
  });

  test("VStack は選んだ要素で描き、どの要素でも同じ属性を付けること", () => {
    const attributes = attributesOnEveryElement(
      (as: ComponentProps<typeof VStack>["as"], ref) => (
        <VStack
          aria-hidden
          aria-label="縦の並び"
          aria-labelledby="heading"
          as={as}
          ref={ref}
          role="alert"
          tabIndex={-1}
        >
          中身
        </VStack>
      ),
      {
        div: true,
        span: true,
        section: true,
        main: true,
        aside: true,
        nav: true,
        ul: true,
        ol: true,
        dl: true,
        label: true,
        output: true,
      },
    );

    expect(attributes).toEqual({
      "aria-hidden": "true",
      "aria-label": "縦の並び",
      "aria-labelledby": "heading",
      role: "alert",
      tabindex: "-1",
    });
  });

  test("Grid は選んだ要素で描くこと", () => {
    const attributes = attributesOnEveryElement(
      (as: ComponentProps<typeof Grid>["as"], ref) => (
        <Grid as={as} gap={2} ref={ref}>
          中身
        </Grid>
      ),
      { div: true, span: true, ul: true, ol: true, section: true },
    );

    expect(attributes).toEqual({});
  });

  test("Center は選んだ要素で描き、どの要素でも同じ属性を付けること", () => {
    const attributes = attributesOnEveryElement(
      (as: ComponentProps<typeof Center>["as"], ref) => (
        <Center aria-hidden as={as} ref={ref}>
          中身
        </Center>
      ),
      { div: true, span: true, output: true },
    );

    expect(attributes).toEqual({ "aria-hidden": "true" });
  });

  test("ZStack は選んだ要素で描き、どの要素でも同じ属性を付けること", () => {
    const attributes = attributesOnEveryElement(
      (as: ComponentProps<typeof ZStack>["as"], ref) => (
        <ZStack aria-hidden as={as} inert ref={ref}>
          中身
        </ZStack>
      ),
      { div: true, span: true, figure: true },
    );

    expect(attributes).toEqual({ "aria-hidden": "true", inert: "" });
  });

  test("Overlay は選んだ要素で描き、どの要素でも同じ属性を付けること", () => {
    const attributes = attributesOnEveryElement(
      (as: ComponentProps<typeof Overlay>["as"], ref) => (
        <Overlay aria-hidden as={as} id="badge" ref={ref}>
          中身
        </Overlay>
      ),
      { div: true, span: true },
    );

    expect(attributes).toEqual({ "aria-hidden": "true", id: "badge" });
  });

  test("Text は選んだ要素で描き、どの要素でも同じ属性を付けること", () => {
    const attributes = attributesOnEveryElement(
      (as: ComponentProps<typeof Text>["as"], ref) => (
        <Text
          aria-hidden
          as={as}
          id="note"
          lang="en"
          ref={ref}
          role="alert"
          title="補足"
        >
          中身
        </Text>
      ),
      { p: true, span: true, div: true, output: true },
    );

    expect(attributes).toEqual({
      "aria-hidden": "true",
      id: "note",
      lang: "en",
      role: "alert",
      title: "補足",
    });
  });
});
