import { cleanup, render } from "@testing-library/react";
import { describe, expect, test } from "bun:test";
import type { ComponentProps, ReactNode } from "react";

import { Center } from "@analemma/ui/layout/center";
import { Grid } from "@analemma/ui/layout/grid";
import { HStack } from "@analemma/ui/layout/h-stack";
import { Overlay } from "@analemma/ui/layout/overlay";
import { VStack } from "@analemma/ui/layout/v-stack";
import { ZStack } from "@analemma/ui/layout/z-stack";
import { Text } from "@analemma/ui/typography";

/** 描いた要素の名前・中身の文字・class を除いた属性。 */
type Rendered = {
  /** 要素の名前。 */
  tag: string;
  /** 中身の文字。 */
  text: string;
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
        text: element.textContent,
        attributes: Object.fromEntries(
          [...element.attributes]
            .filter(({ name }) => name !== "class")
            .map(({ name, value }) => [name, value]),
        ),
      });
    }),
  );

  cleanup();

  return drawn[0] ?? { tag: "", text: "", attributes: {} };
};

const renderEveryElement = <As extends string>(
  draw: Draw<As>,
  elements: Record<NoInfer<As>, true>,
): Rendered => {
  const choices = Object.keys(elements).filter((name): name is As =>
    Object.hasOwn(elements, name),
  );

  const rendered = renderOne(draw, undefined);
  const { text, attributes } = rendered;

  expect(choices.map((as) => renderOne(draw, as))).toEqual(
    choices.map((tag) => ({ tag, text, attributes })),
  );

  return rendered;
};

describe("描く要素を選べる部品", () => {
  test("HStack は選んだ要素(既定は div)で、同じ属性と中身を描くこと", () => {
    const rendered = renderEveryElement(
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

    expect(rendered).toEqual({
      tag: "div",
      text: "中身",
      attributes: {
        id: "row",
        "aria-busy": "true",
        "aria-hidden": "true",
        "aria-label": "並び",
      },
    });
  });

  test("VStack は選んだ要素(既定は div)で、同じ属性と中身を描くこと", () => {
    const rendered = renderEveryElement(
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

    expect(rendered).toEqual({
      tag: "div",
      text: "中身",
      attributes: {
        "aria-hidden": "true",
        "aria-label": "縦の並び",
        "aria-labelledby": "heading",
        role: "alert",
        tabindex: "-1",
      },
    });
  });

  test("Grid は選んだ要素(既定は div)で、中身を描くこと", () => {
    const rendered = renderEveryElement(
      (as: ComponentProps<typeof Grid>["as"], ref) => (
        <Grid as={as} gap={2} ref={ref}>
          中身
        </Grid>
      ),
      { div: true, span: true, ul: true, ol: true, section: true },
    );

    expect(rendered).toEqual({
      tag: "div",
      text: "中身",
      attributes: {},
    });
  });

  test("Center は選んだ要素(既定は div)で、同じ属性と中身を描くこと", () => {
    const rendered = renderEveryElement(
      (as: ComponentProps<typeof Center>["as"], ref) => (
        <Center aria-hidden as={as} ref={ref}>
          中身
        </Center>
      ),
      { div: true, span: true, output: true },
    );

    expect(rendered).toEqual({
      tag: "div",
      text: "中身",
      attributes: { "aria-hidden": "true" },
    });
  });

  test("ZStack は選んだ要素(既定は div)で、同じ属性と中身を描くこと", () => {
    const rendered = renderEveryElement(
      (as: ComponentProps<typeof ZStack>["as"], ref) => (
        <ZStack aria-hidden as={as} inert ref={ref}>
          中身
        </ZStack>
      ),
      { div: true, span: true, figure: true },
    );

    expect(rendered).toEqual({
      tag: "div",
      text: "中身",
      attributes: { "aria-hidden": "true", inert: "" },
    });
  });

  test("Overlay は選んだ要素(既定は div)で、同じ属性と中身を描くこと", () => {
    const rendered = renderEveryElement(
      (as: ComponentProps<typeof Overlay>["as"], ref) => (
        <Overlay aria-hidden as={as} id="badge" ref={ref}>
          中身
        </Overlay>
      ),
      { div: true, span: true },
    );

    expect(rendered).toEqual({
      tag: "div",
      text: "中身",
      attributes: { "aria-hidden": "true", id: "badge" },
    });
  });

  test("Text は選んだ要素(既定は p)で、同じ属性と中身を描くこと", () => {
    const rendered = renderEveryElement(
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

    expect(rendered).toEqual({
      tag: "p",
      text: "中身",
      attributes: {
        "aria-hidden": "true",
        id: "note",
        lang: "en",
        role: "alert",
        title: "補足",
      },
    });
  });
});
