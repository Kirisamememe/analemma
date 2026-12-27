import { expect, test } from "bun:test";

import { articleList } from "@analemma/contract";

import { kind } from "@/db/schema/kind";
import {
  type TestClient,
  createTestClient,
  issueTestDeployToken,
  openTestDatabase,
  signInAsAdmin,
} from "@/test-client";

const readArticleList = (server: TestClient) =>
  server.client.admin.kinds.get({ name: "article-list" });

test("起動すると、公開サイトが定義を送らなくても、プリセットの種類でページモジュールを作れること", async () => {
  await using server = await createTestClient();
  await signInAsAdmin(server);
  await server.resume();

  expect(await readArticleList(server)).toMatchObject({
    name: "article-list",
    label: "記事一覧",
    fields: articleList.definition.fields,
  });

  const { admin } = server.client;
  const tag = await admin.tags.create({ name: "手記" });
  await admin.tags.pin({ id: tag.id });

  const { id } = await admin.pageModules.create({
    kind: "article-list",
    slug: "notes",
    title: "手記",
    content: { articles: tag.id },
  });

  await admin.pageModules.publish({ id });

  expect(
    await server
      .internal()
      .public.pageModules.get({ kind: "article-list", slug: "notes" }),
  ).toMatchObject({ content: { articles: [] } });
});

test("起動し直すと、前の定義は今の定義に替え、同じ定義は書き換えないこと", async () => {
  let now = new Date("2026-01-01T00:00:00.000Z");
  await using server = await createTestClient({ clock: { now: () => now } });
  await signInAsAdmin(server);
  await using database = openTestDatabase(server);

  await database.db.insert(kind).values({
    name: "article-list",
    label: "前のラベル",
    fields: [],
    createdAt: now,
    updatedAt: now,
  });

  now = new Date("2026-01-02T00:00:00.000Z");
  await server.resume();
  const replaced = await readArticleList(server);
  expect(replaced).toMatchObject({
    label: "記事一覧",
    fields: articleList.definition.fields,
    updatedAt: now.toISOString(),
  });

  now = new Date("2026-01-03T00:00:00.000Z");
  await server.resume();
  expect(await readArticleList(server)).toEqual(replaced);
});

test("プリセットの種類と同じ名前の定義は、中身が同じでも断り、一緒に送った種類も作らないこと", async () => {
  await using server = await createTestClient();
  const { passkey } = await signInAsAdmin(server);
  const token = await issueTestDeployToken(server, passkey);
  await server.resume();

  const about = {
    name: "about",
    label: "自己紹介",
    fields: [{ key: "headline", label: "見出し", type: "text" as const }],
  };

  const error = await server
    .internal(token)
    .deploy.kinds.push({ kinds: [about, articleList.definition] })
    .catch((caught: unknown) => caught);

  expect(error).toMatchObject({
    code: "PRESET_KIND_NAMES",
    data: { names: ["article-list"] },
  });
  expect(server.logs.at(-1)).toMatchObject({
    level: "warn",
    details: { names: ["article-list"] },
  });

  const { kinds } = await server.client.admin.kinds.list();
  expect(kinds.map(({ name }) => name)).toEqual(["article-list"]);
});
