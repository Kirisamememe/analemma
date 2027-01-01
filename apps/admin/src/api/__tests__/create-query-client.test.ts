import { ORPCError } from "@orpc/client";
import { QueryObserver, onlineManager } from "@tanstack/react-query";
import { describe, expect, test } from "bun:test";

import { createQueryClient } from "@/api/create-query-client";

/** セッションが無いと知らされた回数を数えるもの。 */
type Counter = {
  /** 知らされた回数。 */
  readonly count: () => number;
  /** query client に渡す関数。 */
  readonly onUnauthorized: () => void;
};

const nextTick = () =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, 0);
  });

const KEPT_KEY = ["admin", "articles", "list"];

const openKept = async () => {
  const queryClient = createQueryClient({ onUnauthorized: () => undefined });
  const replies: Array<() => Promise<string>> = [];
  queryClient.setQueryDefaults(KEPT_KEY, { gcTime: 60_000, retry: false });

  const observer = new QueryObserver(queryClient, {
    queryKey: KEPT_KEY,
    queryFn: () => replies.shift()?.() ?? Promise.resolve("前の一覧"),
  });

  const close = observer.subscribe(() => undefined);
  await nextTick();

  return {
    queryClient,
    replies,
    close: async () => {
      close();
      await nextTick();
    },
    state: () => queryClient.getQueryState(KEPT_KEY),
  };
};

const countCalls = (): Counter => {
  let calls = 0;

  return {
    count: () => calls,
    onUnauthorized: () => {
      calls += 1;
    },
  };
};

describe("画面を離れた後も残す取得", () => {
  test("取得済みのデータを、使う画面が無くなっても残す", async () => {
    const { close, state } = await openKept();
    await close();
    expect(state()?.data).toBe("前の一覧");
  });

  test("変更した後の取り直しが終わっていないデータは、使う画面が無くなったら捨て、その後に届いた結果は残す", async () => {
    const { queryClient, replies, close, state } = await openKept();
    const reply = Promise.withResolvers<string>();
    replies.push(() => reply.promise);

    const refreshed = queryClient.invalidateQueries({ queryKey: KEPT_KEY });
    expect(state()?.data).toBe("前の一覧");
    await close();
    expect(state()).toMatchObject({ data: undefined, status: "pending" });

    reply.resolve("変更した一覧");
    await refreshed;
    expect(state()?.data).toBe("変更した一覧");
  });

  test("使う画面が無い間に変更したデータは、すぐに捨てる", async () => {
    const { queryClient, close, state } = await openKept();
    await close();
    await queryClient.invalidateQueries({ queryKey: KEPT_KEY });
    expect(state()?.data).toBeUndefined();
  });

  test("取り直しに失敗しただけのデータは残し、開き直したときに失敗の表示から始めない", async () => {
    const { queryClient, replies, close, state } = await openKept();
    replies.push(() => Promise.reject(new Error("失敗")));
    await queryClient.refetchQueries({ queryKey: KEPT_KEY });
    expect(state()?.status).toBe("error");

    await close();
    expect(state()).toMatchObject({ data: "前の一覧", status: "success" });
  });

  test("取り直しに失敗した後で変更したデータは、使う画面が無くなったら捨てる", async () => {
    const { queryClient, replies, close, state } = await openKept();
    replies.push(() => Promise.reject(new Error("失敗")));
    await queryClient.refetchQueries({ queryKey: KEPT_KEY });
    await queryClient.invalidateQueries({
      queryKey: KEPT_KEY,
      refetchType: "none",
    });

    await close();
    expect(state()?.data).toBeUndefined();
  });

  test("一度も取得できなかった失敗は、使う画面が無くなったら捨てる", async () => {
    const queryClient = createQueryClient(countCalls());

    const observer = new QueryObserver(queryClient, {
      queryKey: KEPT_KEY,
      queryFn: () => Promise.reject(new Error("失敗")),
      gcTime: 60_000,
      retry: false,
    });

    const close = observer.subscribe(() => undefined);
    await nextTick();
    expect(queryClient.getQueryState(KEPT_KEY)?.status).toBe("error");
    close();
    await nextTick();
    expect(queryClient.getQueryState(KEPT_KEY)).toBeUndefined();
  });
});

describe("createQueryClient", () => {
  test("取得がセッションの無いことを返したら、やり直さずに知らせる", async () => {
    const counter = countCalls();
    const queryClient = createQueryClient(counter);
    let attempts = 0;

    await queryClient
      .query({
        queryKey: ["session"],
        queryFn: () => {
          attempts += 1;

          return Promise.reject(new ORPCError("UNAUTHORIZED"));
        },
        retryDelay: 0,
      })
      .catch(() => undefined);

    expect(attempts).toBe(1);
    expect(counter.count()).toBe(1);
  });

  test("送信がセッションの無いことを返したら、知らせる", async () => {
    const counter = countCalls();
    const queryClient = createQueryClient(counter);

    await queryClient
      .getMutationCache()
      .build(queryClient, {
        mutationFn: () => Promise.reject(new ORPCError("UNAUTHORIZED")),
      })
      .execute(undefined)
      .catch(() => undefined);

    expect(counter.count()).toBe(1);
  });

  test("ほかの失敗では知らせない", async () => {
    const counter = countCalls();
    const queryClient = createQueryClient(counter);

    await queryClient
      .query({
        queryKey: ["pages"],
        queryFn: () => Promise.reject(new ORPCError("NOT_FOUND")),
        retry: false,
      })
      .catch(() => undefined);

    expect(counter.count()).toBe(0);
  });

  test("使う画面の無い取得は、終えたらすぐに捨てる", async () => {
    const queryClient = createQueryClient(countCalls());
    const key = ["admin", "passkeys", "list"];

    await queryClient.query({
      queryKey: key,
      queryFn: () => Promise.resolve(["MacBook"]),
    });
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });

    expect(queryClient.getQueryData(key)).toBeUndefined();
  });

  test("使う画面が無くなった取得は、取得の途中でも捨てる", async () => {
    const queryClient = createQueryClient(countCalls());
    const key = ["admin", "pageModules", "list"];
    const response = Promise.withResolvers<string[]>();

    const observer = new QueryObserver(queryClient, {
      queryKey: key,
      queryFn: () => response.promise,
    });

    const unsubscribe = observer.subscribe(() => undefined);

    expect(queryClient.isFetching({ queryKey: key })).toBe(1);

    unsubscribe();
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });

    expect(queryClient.getQueryCache().find({ queryKey: key })).toBeUndefined();
    expect(queryClient.isFetching()).toBe(0);
    response.resolve(["about"]);
  });

  test("使う画面がすぐに付け直された取得は、捨てない", async () => {
    const queryClient = createQueryClient(countCalls());
    const key = ["admin", "pageModules", "list"];

    const observer = new QueryObserver(queryClient, {
      queryKey: key,
      queryFn: () => Promise.resolve(["about"]),
    });

    observer.subscribe(() => undefined)();
    const unsubscribe = observer.subscribe(() => undefined);
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });

    expect(queryClient.getQueryData(key)).toEqual(["about"]);
    unsubscribe();
  });

  test("使う画面の無い送信の結果は、終えたらすぐに捨てる", async () => {
    const queryClient = createQueryClient(countCalls());

    await queryClient
      .getMutationCache()
      .build(queryClient, { mutationFn: () => Promise.resolve("token") })
      .execute(undefined);
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });

    expect(queryClient.getMutationCache().getAll()).toEqual([]);
  });

  test("画面に focus が戻っても、取り直さない", () => {
    const queryClient = createQueryClient(countCalls());

    expect(queryClient.getDefaultOptions().queries?.refetchOnWindowFocus).toBe(
      false,
    );
  });

  test("オフラインでも送信を保留せず、その場で送って失敗を返す", async () => {
    const queryClient = createQueryClient(countCalls());
    let sent = 0;

    onlineManager.setOnline(false);

    try {
      await queryClient
        .getMutationCache()
        .build(queryClient, {
          mutationFn: () => {
            sent += 1;

            return Promise.reject(new TypeError("Failed to fetch"));
          },
        })
        .execute(undefined)
        .catch(() => undefined);
    } finally {
      onlineManager.setOnline(true);
    }

    expect(sent).toBe(1);
  });

  test("オフラインでも取得を保留せず、その場で取りに行く", async () => {
    const queryClient = createQueryClient(countCalls());
    let fetched = 0;

    onlineManager.setOnline(false);

    try {
      await queryClient
        .query({
          queryKey: ["passkeys"],
          queryFn: () => {
            fetched += 1;

            return Promise.reject(new TypeError("Failed to fetch"));
          },
          retry: false,
        })
        .catch(() => undefined);
    } finally {
      onlineManager.setOnline(true);
    }

    expect(fetched).toBe(1);
  });

  test("開いている画面の取得を、つなぎ直しても取り直さない", async () => {
    const queryClient = createQueryClient(countCalls());
    let fetched = 0;

    queryClient.mount(); // 通信の状態の変化を、画面と同じように受け取る

    const close = new QueryObserver(queryClient, {
      queryKey: ["kinds"],
      queryFn: () => {
        fetched += 1;

        return Promise.resolve("種類");
      },
    }).subscribe(() => undefined);

    await nextTick();
    onlineManager.setOnline(false);
    onlineManager.setOnline(true);
    await nextTick();

    expect(fetched).toBe(1);
    close();
    queryClient.unmount();
  });
});
