import { expect, test } from "bun:test";

import { MISSING_IMAGE } from "@analemma/contract";

import { createTestClient, TEST_ORIGIN } from "@/test-client";

const CACHE = "public, max-age=3600, must-revalidate";

test("Cookie が無くても、contract に書いた大きさの SVG を返し、ほかの origin のページにも埋め込ませること", async () => {
  await using server = await createTestClient();

  const url = `${TEST_ORIGIN}${MISSING_IMAGE.path}`;
  const response = await server.app.fetch(new Request(url));

  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("image/svg+xml");
  expect(response.headers.get("cache-control")).toBe(CACHE);
  expect(response.headers.get("cross-origin-resource-policy")).toBe(
    "cross-origin",
  );
  expect(await response.text()).toStartWith(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${MISSING_IMAGE.width}" height="${MISSING_IMAGE.height}" `,
  );
});

test("HEAD には本文を返さず、ほかのメソッドは 405 にし、内部用のポートでは配らないこと", async () => {
  await using server = await createTestClient();

  const url = `${TEST_ORIGIN}${MISSING_IMAGE.path}`;
  const head = await server.app.fetch(new Request(url, { method: "HEAD" }));
  const post = await server.app.fetch(new Request(url, { method: "POST" }));

  expect(head.status).toBe(200);
  expect(await head.text()).toBe("");
  expect(post.status).toBe(405);
  expect(post.headers.get("allow")).toBe("GET, HEAD");
  expect((await server.internalApp.request(MISSING_IMAGE.path)).status).toBe(
    404,
  );
});
