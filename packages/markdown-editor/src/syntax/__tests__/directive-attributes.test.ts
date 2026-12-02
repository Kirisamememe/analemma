import { describe, expect, test } from "bun:test";

import { attributesOf } from "../directive-attributes";

describe("directive の属性", () => {
  test("`#` で書いた ID と、`.` で書いた class を、名前と値にして読むこと", () => {
    expect(attributesOf("{#abc .wide .tall}")).toEqual({
      id: "abc",
      class: "wide tall",
    });
  });

  test("名前と値を、`=` の前後の空白と、引用符を除いて読むこと", () => {
    expect(
      attributesOf("{id = abc title=\"a b\" lang='ja' width=400}"),
    ).toEqual({ id: "abc", title: "a b", lang: "ja", width: "400" });
  });

  test("値の無い属性は、空の値にすること", () => {
    expect(attributesOf("{open}")).toEqual({ open: "" });
  });

  test("同じ名前を2つ書いたら、後ろの値にすること", () => {
    expect(attributesOf("{#a#b}")).toEqual({ id: "b" });
    expect(attributesOf("{#a id=c}")).toEqual({ id: "c" });
  });

  test("属性の無い `{}` は、空にすること", () => {
    expect(attributesOf("{}")).toEqual({});
  });
});
