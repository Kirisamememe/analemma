import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test } from "bun:test";

import type { Authenticator } from "@/features/auth/webauthn";
import { wrapFakeRoute } from "@/testing/create-fake-api";
import { createEnrollmentRoutes } from "@/testing/fake-routes/create-enrollment-routes";
import { renderApp } from "@/testing/render-app";

afterEach(cleanup);

const CREDENTIAL = {
  id: "credential-ids",
  type: "public-key" as const,
  response: {
    clientDataJSON: "AQ",
    attestationObject: "Ag",
    transports: ["internal"],
  },
};

const registering = (
  answer: Awaited<ReturnType<Authenticator["register"]>>,
): Authenticator => ({
  authenticate: () => Promise.resolve({ _tag: "Cancelled" }),
  register: () => Promise.resolve(answer),
});

const EXPIRY = { output: { expiresAt: "2026-01-08T00:00:00.000Z" } };

const submitName = async (name: string): Promise<void> => {
  await userEvent.type(
    await screen.findByRole("textbox", {
      name: "パスキーの名前",
      description: "端末の名前など、パスキーを見分けるための名前（64文字まで）",
    }),
    name,
  );
  await userEvent.click(screen.getByRole("button", { name: "パスキーを登録" }));
};

describe("EnrollPage", () => {
  test("名前を付けてパスキーを登録すると、ログインしてホームに移り、履歴から登録用 URL を消す", async () => {
    const server = createEnrollmentRoutes(EXPIRY);

    const { history } = renderApp({
      path: "/enroll#abc.def",
      routes: server.routes,
      authenticator: registering({ _tag: "Answered", credential: CREDENTIAL }),
    });

    await submitName("MacBook");

    expect(
      await screen.findByRole("heading", { name: "ホーム" }),
    ).toBeDefined();
    expect(server.registered()).toEqual({
      token: "abc.def",
      name: "MacBook",
      credential: CREDENTIAL,
    });
    expect(history.location.pathname).toBe("/");
    expect(history.length).toBe(1);
  });

  test("登録用 URL に token が無ければ、そのことを知らせ、フォームを出さない", async () => {
    renderApp({
      path: "/enroll",
      routes: createEnrollmentRoutes(EXPIRY).routes,
    });

    expect((await screen.findByRole("alert")).textContent).toBe(
      "登録用 URL が不完全です。サーバーのコマンドで発行し直してください。",
    );
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  test("使えなくなった登録用 URL なら、出し直すよう知らせる", async () => {
    renderApp({
      path: "/enroll#abc.def",
      routes: createEnrollmentRoutes({
        error: "INVALID_ENROLLMENT",
      }).routes,
      authenticator: registering({ _tag: "Answered", credential: CREDENTIAL }),
    });

    await submitName("MacBook");

    expect((await screen.findByRole("alert")).textContent).toContain(
      "この登録用 URL は使えません。",
    );
  });

  test("server がパスキーを断ったら、失敗の Toast で知らせ、画面には残さない", async () => {
    renderApp({
      path: "/enroll#abc.def",
      routes: createEnrollmentRoutes({ error: "INVALID_CREDENTIAL" }).routes,
      authenticator: registering({ _tag: "Answered", credential: CREDENTIAL }),
    });

    await submitName("MacBook");

    const toast = await within(
      await screen.findByRole("region", { name: /通知/v }),
    ).findByRole("alert");

    expect(toast.textContent).toBe("パスキーを登録できませんでした");
    expect(screen.getAllByRole("alert")).toEqual([toast]);
  });

  test("登録済みの認証器なら、ログイン画面へのリンクを出す", async () => {
    renderApp({
      path: "/enroll#abc.def",
      routes: createEnrollmentRoutes(EXPIRY).routes,
      authenticator: registering({ _tag: "AlreadyRegistered" }),
    });

    await submitName("MacBook");

    expect(
      await screen.findByRole("link", { name: "ログイン画面へ" }),
    ).toBeDefined();
    expect(screen.getByRole("alert").textContent).toContain(
      "この認証器には、この管理画面のパスキーがすでに登録されています",
    );
  });

  test("開いたら、token を覚えて、URL と履歴から token を消す", async () => {
    const server = createEnrollmentRoutes(EXPIRY);

    const { history } = renderApp({
      path: "/enroll#abc.def",
      routes: server.routes,
      authenticator: registering({ _tag: "Answered", credential: CREDENTIAL }),
    });

    await screen.findByRole("textbox", { name: "パスキーの名前" });

    expect(history.location.hash).toBe("");
    expect(history.length).toBe(1);

    await submitName("MacBook");
    await screen.findByRole("heading", { name: "ホーム" });

    expect(server.registered()).toMatchObject({ token: "abc.def" });
  });

  test("名前は、contract の上限の64文字までしか入力できない", async () => {
    const server = createEnrollmentRoutes(EXPIRY);

    renderApp({
      path: "/enroll#abc.def",
      routes: server.routes,
      authenticator: registering({ _tag: "Answered", credential: CREDENTIAL }),
    });

    await submitName("a".repeat(65));

    await screen.findByRole("heading", { name: "ホーム" });
    expect(server.registered()?.name).toBe("a".repeat(64));
  });

  test("空白だけの名前は、パスキーを作る前に、入力欄で知らせる", async () => {
    const server = createEnrollmentRoutes(EXPIRY);

    const { calls } = renderApp({
      path: "/enroll#abc.def",
      routes: server.routes,
      authenticator: registering({ _tag: "Answered", credential: CREDENTIAL }),
    });

    await submitName("   ");

    expect(
      await screen.findByRole("textbox", {
        name: "パスキーの名前",
        description:
          /名前は1〜64文字で、改行や制御文字を使わずに入力してください/v,
      }),
    ).toBeDefined();
    expect(calls).not.toContain("auth/enrollment/options");
  });

  test("開いたまま新しい登録用 URL を開くと、前の知らせを消し、新しい token で登録する", async () => {
    const server = createEnrollmentRoutes(EXPIRY);
    const register = server.routes["auth/enrollment/register"];

    const { history } = renderApp({
      path: "/enroll#old.token",
      routes: {
        ...server.routes,
        "auth/enrollment/register": wrapFakeRoute(register, (input) =>
          input.token === "old.token"
            ? { error: "INVALID_ENROLLMENT" }
            : register(input),
        ),
      },
      authenticator: registering({ _tag: "Answered", credential: CREDENTIAL }),
    });

    await submitName("MacBook");
    await screen.findByRole("alert");
    history.push("/enroll#new.token");
    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });

    expect(screen.queryByRole("alert")).toBeNull();
    expect(history.location.hash).toBe("");

    await userEvent.click(
      screen.getByRole("button", { name: "パスキーを登録" }),
    );
    await screen.findByRole("heading", { name: "ホーム" });

    expect(server.registered()).toMatchObject({ token: "new.token" });
  });
});
