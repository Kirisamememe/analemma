import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";

const theme = await readFile(
  new URL("../src/theme.css", import.meta.url),
  "utf8",
);

const FORCED_COLORS =
  /@media \(forced-colors: active\) \{\s*:root \{(?<block>[^\}]*)\}/v;

const source = theme.replaceAll(/\/\*[\s\S]*?\*\//gv, "");
const forcedColors = FORCED_COLORS.exec(source)?.groups?.["block"] ?? "";
const normal = source.replace(FORCED_COLORS, "");

const AA = 4.5;
const AA_SHAPE = 3; // 文字でない図形や状態
const SCHEMES = ["light", "dark"] as const;

const SURFACES = [
  "canvas",
  "surface",
  "surface-muted",
  "surface-inset",
  "surface-raised",
] as const;

const ACCENT_TINT_SURFACES = ["canvas", "surface"] as const; // Button の accent を置く面

const INKS = ["accent", "info", "success", "warning", "danger"] as const;
const TINT = 0.1;
const WITHOUT_FILL = ["on-media"];

const STACKED_SURFACES = [
  ["surface", "canvas"],
  ["surface-muted", "canvas"],
  ["surface-muted", "surface"],
  ["surface-inset", "surface"],
  ["surface-raised", "surface-inset"],
  ["surface-strong", "canvas"],
] as const; // 実際に重ねて使う、上の面と下の面

const VISIBLE_STEP = 1.02;

const LINES = [
  { line: "line", on: "surface", contrast: 1.3 },
  { line: "line-strong", on: "surface", contrast: 2.1 },
  { line: "edge-side-color", on: "canvas", contrast: 1.25 },
] as const; // 決めた濃さと、それを測る面

const LINE_TOLERANCE = 0.015; // light と dark の濃さの差として認める幅

const SYSTEM_COLOR =
  /^(?:Canvas|CanvasText|LinkText|VisitedText|ActiveText|ButtonFace|ButtonText|ButtonBorder|Field|FieldText|Highlight|HighlightText|SelectedItem|SelectedItemText|Mark|MarkText|GrayText|AccentColor|AccentColorText)$/v;

/** gamma を外した、sRGB の3つのチャンネルの値(0〜1)。 */
type LinearRgb = readonly [number, number, number];

/** light と dark の、どちらの色か。 */
type Scheme = (typeof SCHEMES)[number];

/** 下の色の上に、不透明度を付けて重ねる色。 */
type Layer = {
  /** 重ねる色。 */
  readonly color: LinearRgb;
  /** 不透明度(0〜1)。 */
  readonly alpha: number;
};

const definitionsOf = (css: string, prefix: string): Map<string, string[]> => {
  const definitions = new Map<string, string[]>();

  for (const { groups } of css.matchAll(
    new RegExp(`--${prefix}-(?<name>[a-z0-9\\-]+):\\s*(?<value>[^;]+);`, "gv"),
  )) {
    const name = groups?.["name"] ?? "";

    definitions.set(name, [
      ...(definitions.get(name) ?? []),
      (groups?.["value"] ?? "").trim(),
    ]);
  }

  return definitions;
};

const palette = definitionsOf(normal, "palette");
const edges = definitionsOf(normal, "edge");
const colors = definitionsOf(normal, "color");
const forced = definitionsOf(forcedColors, "color");

const clamp = (channel: number): number => Math.min(1, Math.max(0, channel));

const fromOklch = (value: string): LinearRgb => {
  const match = /^oklch\((?<l>[\d.]+) (?<c>[\d.]+) (?<h>[\d.]+)\)$/v.exec(
    value,
  );

  if (match === null) {
    throw new Error(`oklch() で書いていない色です: ${value}`);
  }

  const lightness = Number(match.groups?.["l"]);
  const chroma = Number(match.groups?.["c"]);
  const hue = (Number(match.groups?.["h"]) * Math.PI) / 180;
  const a = chroma * Math.cos(hue);
  const b = chroma * Math.sin(hue);
  const l = (lightness + 0.396_337_777_4 * a + 0.215_803_757_3 * b) ** 3;
  const m = (lightness - 0.105_561_345_8 * a - 0.063_854_172_8 * b) ** 3;
  const s = (lightness - 0.089_484_177_5 * a - 1.291_485_548 * b) ** 3;

  return [
    clamp(4.076_741_662_1 * l - 3.307_711_591_3 * m + 0.230_969_929_2 * s),
    clamp(-1.268_438_004_6 * l + 2.609_757_401_1 * m - 0.341_319_396_5 * s),
    clamp(-0.004_196_086_3 * l - 0.703_418_614_7 * m + 1.707_614_701 * s),
  ];
};

const resolve = (value: string): LinearRgb => {
  const variable = /^var\(--palette-(?<name>[a-z0-9\-]+)\)$/v.exec(value);

  return fromOklch(
    variable === null
      ? value
      : (palette.get(variable.groups?.["name"] ?? "")?.[0] ?? ""),
  );
};

const colorOf = (name: string, scheme: Scheme): LinearRgb => {
  const value = colors.get(name)?.[0] ?? "";
  const both = /^light-dark\((?<light>[^,]+),(?<dark>[^,]+)\)$/v.exec(value);

  return resolve((both?.groups?.[scheme] ?? value).trim());
};

const layerOf = (name: string, scheme: Scheme): Layer => {
  const value =
    colors.get(name)?.[0] ?? edges.get(name.replace(/^edge-/v, ""))?.[0] ?? "";

  const percents = [
    ...value.matchAll(
      /color-mix\(in oklab, var\(--color-fg\) (?<percent>[\d.]+)%, transparent\)/gv,
    ),
  ].map(({ groups }) => Number(groups?.["percent"]) / 100);

  if (percents.length === 0) return { color: colorOf(name, scheme), alpha: 1 };

  return {
    color: colorOf("fg", scheme),
    alpha: percents[SCHEMES.indexOf(scheme)] ?? Number.NaN,
  };
};

const encode = (channel: number): number =>
  channel <= 0.003_130_8
    ? channel * 12.92
    : 1.055 * channel ** (1 / 2.4) - 0.055;

const decode = (channel: number): number =>
  channel <= 0.040_45 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

const over = ({ color, alpha }: Layer, base: LinearRgb): LinearRgb => [
  decode(alpha * encode(color[0]) + (1 - alpha) * encode(base[0])),
  decode(alpha * encode(color[1]) + (1 - alpha) * encode(base[1])),
  decode(alpha * encode(color[2]) + (1 - alpha) * encode(base[2])),
];

const luminance = ([r, g, b]: LinearRgb): number =>
  0.2126 * r + 0.7152 * g + 0.0722 * b;

const contrast = (first: LinearRgb, second: LinearRgb): number => {
  const [one, other] = [luminance(first), luminance(second)];

  return (Math.max(one, other) + 0.05) / (Math.min(one, other) + 0.05);
};

const HOVER_OVERLAY =
  Number(
    /@utility state-hover \{\s*background-image: linear-gradient\(\s*color-mix\(in oklab, currentColor (?<percent>\d+)%, transparent\) 0 0\s*\);\s*\}/v.exec(
      source,
    )?.groups?.["percent"],
  ) / 100;

const TEXTS_ON_FILLS = [...colors.keys()].filter((name) =>
  name.startsWith("on-"),
);

const FILLS = TEXTS_ON_FILLS.flatMap((text) => {
  const fill = text.replace(/^on-/v, "");

  return colors.has(fill)
    ? SCHEMES.map((scheme) => ({ text, fill, scheme }))
    : [];
});

describe("theme.css の色の定義", () => {
  test("役割の色とパレットの色と縁の色は、forced-colors の外では1か所だけで定義する", () => {
    expect(
      [...colors, ...palette, ...edges].filter(
        ([, values]) => values.length !== 1,
      ),
    ).toEqual([]);
  });

  test("灰色の段は、色相がどれも同じで、彩度は中間の明るさから白と黒へ向かって下がる", () => {
    const grays = [...palette]
      .filter(([name]) => name.startsWith("neutral-"))
      .map(([, [value]]) => (value ?? "").match(/[\d.]+/gv)?.map(Number) ?? [])
      .toSorted(([first = 0], [second = 0]) => first - second);

    const hues = grays
      .filter(([, chroma]) => chroma !== 0)
      .map(([, , hue]) => hue);

    const chromas = grays.map(([, chroma = 0]) => chroma);
    const peak = chromas.indexOf(Math.max(...chromas));

    expect(new Set(hues).size).toBe(1);
    expect(chromas.slice(0, peak + 1)).toEqual(
      chromas.slice(0, peak + 1).toSorted((first, second) => first - second),
    );
    expect(chromas.slice(peak)).toEqual(
      chromas.slice(peak).toSorted((first, second) => second - first),
    );
  });

  test("forced-colors では、塗りをシステムの Highlight に、その上の文字を HighlightText に差し替える", () => {
    expect([...forced.keys()].length).toBeGreaterThan(0);
    expect(
      [...forced].filter(
        ([, values]) => !values.every((value) => SYSTEM_COLOR.test(value)),
      ),
    ).toEqual([]);
    expect(
      FILLS.filter(({ scheme }) => scheme === "light")
        .filter(({ fill, text }) => forced.has(fill) || forced.has(text))
        .map(({ fill, text }) => [forced.get(fill), forced.get(text)]),
    ).toEqual(
      FILLS.filter(({ scheme }) => scheme === "light")
        .filter(({ fill, text }) => forced.has(fill) || forced.has(text))
        .map(() => [["Highlight"], ["HighlightText"]]),
    );
  });

  test("on-X の色は、どれも X の塗りの色と組になる(画像の上の文字の on-media を除く)", () => {
    expect(FILLS.length).toBeGreaterThan(0);
    expect(
      TEXTS_ON_FILLS.filter((text) => !colors.has(text.replace(/^on-/v, ""))),
    ).toEqual(WITHOUT_FILL);
  });

  test("hover の重ねは、1か所だけで、文字の色を透明と混ぜたものとして読み取れる", () => {
    expect(source.split("@utility state-hover ")).toHaveLength(2);
    expect(HOVER_OVERLAY).toBeGreaterThan(0);
    expect(HOVER_OVERLAY).toBeLessThan(1);
  });
});

describe("theme.css の色のコントラスト(WCAG の AA)", () => {
  test.each(FILLS)(
    "$scheme の $fill の塗りの上で、$text の文字が 4.5:1 に届く(hover の重ねも)",
    ({ text, fill, scheme }) => {
      const foreground = colorOf(text, scheme);
      const background = colorOf(fill, scheme);

      expect(contrast(foreground, background)).toBeGreaterThanOrEqual(AA);

      expect(
        contrast(
          foreground,
          over({ color: foreground, alpha: HOVER_OVERLAY }, background),
        ),
      ).toBeGreaterThanOrEqual(AA);
    },
  );

  test.each(
    INKS.flatMap((ink) =>
      SCHEMES.flatMap((scheme) =>
        SURFACES.map((surface) => ({ ink, scheme, surface })),
      ),
    ),
  )(
    "$scheme の $surface の上で、$ink の文字が、地の上でも /10 の薄い面の上でも 4.5:1 に届く",
    ({ ink, scheme, surface }) => {
      const foreground = colorOf(ink, scheme);
      const background = colorOf(surface, scheme);

      expect(contrast(foreground, background)).toBeGreaterThanOrEqual(AA);
      expect(
        contrast(
          foreground,
          over({ color: foreground, alpha: TINT }, background),
        ),
      ).toBeGreaterThanOrEqual(AA);
    },
  );

  test.each(
    SCHEMES.flatMap((scheme) =>
      SURFACES.map((surface) => ({ scheme, surface })),
    ),
  )(
    "$scheme の $surface の上で、fg と fg-muted の文字が 4.5:1 に届く",
    ({ scheme, surface }) => {
      const background = colorOf(surface, scheme);

      expect(
        contrast(colorOf("fg", scheme), background),
      ).toBeGreaterThanOrEqual(AA);
      expect(
        contrast(colorOf("fg-muted", scheme), background),
      ).toBeGreaterThanOrEqual(AA);
    },
  );

  test.each(SCHEMES.map((scheme) => ({ scheme })))(
    "$scheme の surface-strong の上で、dark の fg と fg-muted の文字が 4.5:1 に届く",
    ({ scheme }) => {
      const background = colorOf("surface-strong", scheme);

      expect(
        contrast(colorOf("fg", "dark"), background),
      ).toBeGreaterThanOrEqual(AA);
      expect(
        contrast(colorOf("fg-muted", "dark"), background),
      ).toBeGreaterThanOrEqual(AA);
    },
  );

  test.each(
    SCHEMES.flatMap((scheme) =>
      ACCENT_TINT_SURFACES.map((surface) => ({ scheme, surface })),
    ),
  )(
    "$scheme の $surface の上で、accent の文字が、/5 の薄い面に hover を重ねても 4.5:1 に届く",
    ({ scheme, surface }) => {
      const accent = colorOf("accent", scheme);

      const fill = over(
        { color: accent, alpha: 0.05 },
        colorOf(surface, scheme),
      );

      expect(
        contrast(accent, over({ color: accent, alpha: HOVER_OVERLAY }, fill)),
      ).toBeGreaterThanOrEqual(AA);
    },
  );
});

describe("theme.css の focus の ring の見分け", () => {
  test.each(
    SCHEMES.flatMap((scheme) =>
      SURFACES.map((surface) => ({ scheme, surface })),
    ),
  )(
    "$scheme の $surface の上で、focus が 3:1 に届く",
    ({ scheme, surface }) => {
      expect(
        contrast(colorOf("focus", scheme), colorOf(surface, scheme)),
      ).toBeGreaterThanOrEqual(AA_SHAPE);
    },
  );

  test.each(SCHEMES.map((scheme) => ({ scheme })))(
    "$scheme の surface-strong の上で、dark の focus が 3:1 に届く",
    ({ scheme }) => {
      expect(
        contrast(colorOf("focus", "dark"), colorOf("surface-strong", scheme)),
      ).toBeGreaterThanOrEqual(AA_SHAPE);
    },
  );

  test.each(SCHEMES.map((scheme) => ({ scheme })))(
    "$scheme で、選択中を表す accent と focus の濃さが 2:1 より離れている",
    ({ scheme }) => {
      expect(
        contrast(colorOf("focus", scheme), colorOf("accent", scheme)),
      ).toBeGreaterThan(2);
    },
  );
});

describe("theme.css の面と線の見分け", () => {
  test.each(
    STACKED_SURFACES.flatMap(([surface, base]) =>
      SCHEMES.map((scheme) => ({ surface, base, scheme })),
    ),
  )(
    "$scheme の $surface は、下に来る $base と見分けられる",
    ({ surface, base, scheme }) => {
      expect(
        contrast(colorOf(surface, scheme), colorOf(base, scheme)),
      ).toBeGreaterThanOrEqual(VISIBLE_STEP);
    },
  );

  test.each(LINES)(
    "$on の上の $line の線は、light と dark の濃さがそろい、決めた $contrast:1 になる",
    ({ line, on, contrast: expected }) => {
      const [light = 0, dark = 0] = SCHEMES.map((scheme) => {
        const background = colorOf(on, scheme);

        return contrast(over(layerOf(line, scheme), background), background);
      });

      expect(Math.abs(light - expected)).toBeLessThanOrEqual(LINE_TOLERANCE);
      expect(Math.abs(dark - expected)).toBeLessThanOrEqual(LINE_TOLERANCE);
      expect(Math.abs(light - dark)).toBeLessThanOrEqual(LINE_TOLERANCE);
    },
  );
});
