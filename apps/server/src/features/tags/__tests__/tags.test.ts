import { expect, test } from "bun:test";

import { catchErrorCode, createTestClient, signInAsAdmin } from "@/test-client";

const missing = "019b0000-0000-7000-8000-000000000000";

test("タグ名の前後の空白を除いて重複を断り、大小文字は区別すること", async () => {
  await using server = await createTestClient();
  const api = server.client.admin.tags;
  expect(await catchErrorCode(api.list({ scope: "all" }))).toBe("UNAUTHORIZED");
  await signInAsAdmin(server);
  const first = await api.create({ name: "　Sea " });
  const second = await api.create({ name: "sea" });
  expect(first.name).toBe("Sea");
  expect(await catchErrorCode(api.create({ name: " Sea" }))).toBe("NAME_TAKEN");
  expect(await catchErrorCode(api.rename({ ...second, name: "Sea " }))).toBe(
    "NAME_TAKEN",
  );
  expect(await api.rename({ ...first, name: "海　" })).toEqual({
    ...first,
    name: "海",
  });
  expect(await api.rename({ ...first, name: "海" })).toEqual({
    ...first,
    name: "海",
  });

  const maxLength = await api.create({ name: "山".repeat(16) });
  expect(maxLength.name).toBe("山".repeat(16));
  expect(
    await api.rename({ ...maxLength, name: ` ${"川".repeat(16)} ` }),
  ).toEqual({
    ...maxLength,
    name: "川".repeat(16),
  });

  for (const name of [" ", "山\n海", "山".repeat(17)]) {
    expect(await catchErrorCode(api.create({ name }))).toBe("BAD_REQUEST");
  }

  expect(await catchErrorCode(api.rename({ id: missing, name: "海" }))).toBe(
    "NOT_FOUND",
  );
});
