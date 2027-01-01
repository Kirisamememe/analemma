import {
  type WebAuthnRejection,
  reject,
} from "@/features/auth/webauthn/rejection";

/** clientDataJSON のうち、検証に使う値。 */
export type ClientData = {
  /** どの結果か。 */
  readonly _tag: "Parsed";
  /** `webauthn.create` か `webauthn.get`。 */
  readonly type: string;
  /** server が発行した challenge の base64url。 */
  readonly challenge: string;
  /** リクエストを作ったページの origin。 */
  readonly origin: string;
  /** ほかの origin の iframe の中で作られたか。 */
  readonly crossOrigin: boolean;
  /** `topOrigin` プロパティがあるか。 */
  readonly hasTopOrigin: boolean;
};

const utf8 = new TextDecoder("utf-8");

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const invalid = (problem: string): WebAuthnRejection =>
  reject(`clientDataJSON: ${problem}`);

/** clientDataJSON を読む。 */
export const parseClientData = (
  bytes: Uint8Array,
): ClientData | WebAuthnRejection => {
  const value: unknown = JSON.parse(utf8.decode(bytes));

  if (!isRecord(value)) {
    return invalid("JSON のオブジェクトでない");
  }

  const { challenge, crossOrigin, origin, type } = value;

  if (
    typeof type !== "string" ||
    typeof challenge !== "string" ||
    typeof origin !== "string" ||
    (crossOrigin !== undefined && typeof crossOrigin !== "boolean")
  ) {
    return invalid("type・challenge・origin・crossOrigin の型が違う");
  }

  return {
    _tag: "Parsed",
    type,
    challenge,
    origin,
    crossOrigin: crossOrigin === true,
    hasTopOrigin: Object.hasOwn(value, "topOrigin"),
  };
};
