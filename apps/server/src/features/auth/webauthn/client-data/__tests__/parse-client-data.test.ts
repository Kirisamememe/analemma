import { describe, expect, test } from "bun:test";

import { parseClientData } from "@/features/auth/webauthn/client-data/parse-client-data";

const encode = (value: unknown): Uint8Array =>
  new TextEncoder().encode(JSON.stringify(value));

const validPayload = {
  type: "webauthn.get",
  challenge: "dGVzdA",
  origin: "https://cms.example.test",
};

describe("parseClientData", () => {
  test("crossOrigin を省いた正当なオブジェクトを crossOrigin: false として読み、topOrigin の有無も返すこと", () => {
    expect(parseClientData(encode(validPayload))).toEqual({
      _tag: "Parsed",
      ...validPayload,
      crossOrigin: false,
      hasTopOrigin: false,
    });

    expect(
      parseClientData(
        encode({
          ...validPayload,
          crossOrigin: true,
          topOrigin: "https://parent.example.test",
          extra: 123,
        }),
      ),
    ).toEqual({
      _tag: "Parsed",
      ...validPayload,
      crossOrigin: true,
      hasTopOrigin: true,
    });
  });

  test("オブジェクトでない値と、プロパティの型が違う値を断ること", () => {
    for (const invalidValue of [
      null,
      [],
      "text",
      42,
      { ...validPayload, crossOrigin: null },
      { ...validPayload, crossOrigin: "true" },
      { ...validPayload, type: 1 },
      { ...validPayload, challenge: undefined },
      { ...validPayload, origin: null },
    ]) {
      expect(parseClientData(encode(invalidValue))).toMatchObject({
        _tag: "Rejected",
      });
    }
  });
});
